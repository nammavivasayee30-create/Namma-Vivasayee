package app

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Vivasayam (Farming) and Book My Slot directory content.
// The response has exactly the shape of `defaultData` in frontend/public/vivasayam/js/data.js,
// so the unchanged js/app.js can render it through window.getData().
// The assembled JSON is cached in Redis and cleared whenever an administrator edits the content.

const (
	vivCacheKey = "viv:data:v1"
	vivCacheTTL = time.Hour
)

const vivQuery = `
select json_build_object(
  'thirukkurals', coalesce((select json_agg(json_build_object('kuralNo', k.kural_no, 'ta', k.ta, 'en', k.en) order by k.sort, k.kural_no) from viv_kurals k), '[]'),
  'gallerySlides', coalesce((select json_agg(json_build_object('id', s.id, 'image', s.image, 'tag', s.tag, 'ta', s.ta, 'en', s.en) order by s.sort, s.id) from viv_slides s), '[]'),
  'categories', coalesce((select json_agg(json_build_object('id', c.id, 'image', c.image, 'ta', c.ta, 'en', c.en) order by c.sort, c.id) from viv_categories c), '[]'),
  'topics', coalesce((select json_agg(json_build_object('id', t.id, 'categoryId', t.category_id, 'ta', t.ta, 'en', t.en) order by t.sort, t.id) from viv_topics t), '[]'),
  'bookingServices', coalesce((select json_agg(json_build_object(
      'id', sv.id, 'icon', sv.icon, 'image', sv.image, 'ta', sv.ta, 'en', sv.en,
      'listings', coalesce((select json_agg(json_build_object('id', l.id, 'cities', l.cities, 'ta', l.ta, 'en', l.en) order by l.sort, l.id) from viv_listings l where l.service_id = sv.id), '[]'),
      'products', coalesce((select json_agg(json_build_object(
          'id', p.id, 'categoryId', p.category_id, 'categoryName', coalesce(p.category_name, ''), 'title', p.title, 'titleTa', p.title_ta, 'image', p.image,
          'description', p.description, 'descriptionTa', p.description_ta,
          'specifications', p.specifications, 'specificationsTa', p.specifications_ta,
          'optionType', p.option_type, 'price', p.price, 'priceUnit', p.price_unit,
          'pricePerDay', coalesce(p.price_per_day, ''),
          'pricePerAcre', coalesce(p.price_per_acre, ''),
          'purchasePrice', coalesce(p.purchase_price, ''),
          'wholesalePrice', coalesce(p.wholesale_price, ''),
          'packSize', coalesce(p.pack_size, ''),
          'availability', p.availability, 'bookingRequirements', p.booking_requirements,
          'bookingRequirementsTa', p.booking_requirements_ta,
          'providerName', coalesce(p.provider_name, 'Namma Vivasayee Verified Hub'),
          'providerInfo', coalesce(p.provider_info, 'Verified & Certified Service Provider'),
          'serviceLocations', coalesce(p.service_locations, '{}'),
          'isActive', coalesce(p.is_active, true),
          'serviceId', coalesce(p.service_id, '')
      ) order by p.sort, p.id) from bms_products p where p.category_id = sv.id and coalesce(p.is_active, true) = true), '[]'),
      'services', coalesce((select json_agg(json_build_object(
          'id', ms.id, 'categoryId', ms.category_id, 'image', ms.image, 'art', ms.art, 'en', ms.en, 'ta', ms.ta
      ) order by ms.sort, ms.id) from bms_services ms where ms.category_id = sv.id), '[]')
    ) order by sv.sort, sv.id) from viv_services sv), '[]')
)`

func (s *Server) loadVivasayam(ctx context.Context) ([]byte, error) {
	body, _, err := s.vivasayamCached(ctx)
	return body, err
}

// clearVivasayamCache is called after every admin edit: bumping the version makes every server copy reload.
func (s *Server) clearVivasayamCache(ctx context.Context) {
	s.rdb.Incr(ctx, vivVersionKey)
	s.rdb.Del(ctx, vivCacheKey)
	s.vivMem.mu.Lock()
	s.vivMem.body = nil
	s.vivMem.mu.Unlock()
}

func (s *Server) vivasayamData(c *gin.Context) {
	body, etag, err := s.vivasayamCached(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load farming content")
		return
	}
	// "no-cache" = the browser may keep a copy but must ask first; an unchanged copy costs a tiny 304.
	c.Header("Cache-Control", "no-cache")
	c.Header("ETag", etag)
	if strings.Contains(c.GetHeader("If-None-Match"), etag) {
		c.Status(http.StatusNotModified)
		return
	}
	c.Data(http.StatusOK, "application/json; charset=utf-8", body)
}
