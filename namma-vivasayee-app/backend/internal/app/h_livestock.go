package app

import (
	"net/http"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

// "My animals": a member's livestock register with vaccination records. The app works out the next due
// dates from the schedules in frontend/src/data/livestock.json.

var (
	animalSpecies = map[string]bool{"cow": true, "buffalo": true, "goat": true, "sheep": true, "poultry": true, "pig": true}
	reVaccineID   = regexp.MustCompile(`^[a-z0-9-]{2,40}$`)
	reTag         = regexp.MustCompile(`^\d{12}$`)
)

type animalReq struct {
	Species   string `json:"species"`
	Name      string `json:"name"`
	Tag       string `json:"tag"`
	BirthDate string `json:"birth_date"`
	Sex       string `json:"sex"`
	Breed     string `json:"breed"`
	HeadCount int    `json:"head_count"`
}

func (b *animalReq) check() string {
	b.Name, b.Tag, b.Breed, b.BirthDate = clean(b.Name), strings.ReplaceAll(clean(b.Tag), " ", ""), clean(b.Breed), clean(b.BirthDate)
	switch {
	case !animalSpecies[b.Species]:
		return "Choose the type of animal"
	case b.Tag != "" && !reTag.MatchString(b.Tag):
		return "Ear-tag number must be 12 digits"
	case b.BirthDate != "" && !reDate.MatchString(b.BirthDate):
		return "Please check the date of birth"
	case b.Sex != "female" && b.Sex != "male":
		return "Choose female or male"
	case len(b.Name) > 60 || len(b.Breed) > 60:
		return "Name or breed is too long"
	}
	if b.HeadCount < 1 || b.Species != "poultry" {
		b.HeadCount = 1
	}
	if b.HeadCount > 100000 {
		return "Please check the number of birds"
	}
	return ""
}

func (s *Server) listAnimals(c *gin.Context) {
	s.jsonList(c, "animals", `select coalesce(json_agg(a order by a.created_at), '[]') from (
		select x.id, x.species, x.name, x.tag, x.birth_date, x.sex, x.breed, x.head_count, x.created_at,
		       coalesce((select json_agg(v order by v.given_on desc) from (select id, vaccine, given_on, note from animal_vaccinations where animal_id = x.id) v), '[]') as vaccinations
		from animals x where x.nv_id = $1) a`, me(c).NvID)
}

func (s *Server) saveAnimal(c *gin.Context) {
	u := me(c)
	var b animalReq
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if msg := b.check(); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	var id int64
	var err error
	if c.Param("id") == "" {
		var n int
		_ = s.db.QueryRow(c, `select count(*) from animals where nv_id = $1`, u.NvID).Scan(&n)
		if n >= 500 {
			fail(c, http.StatusBadRequest, "You can keep up to 500 animals in the register")
			return
		}
		err = s.db.QueryRow(c, `insert into animals (nv_id, species, name, tag, birth_date, sex, breed, head_count) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
			u.NvID, b.Species, b.Name, nullable(b.Tag), nullable(b.BirthDate), b.Sex, b.Breed, b.HeadCount).Scan(&id)
	} else {
		err = s.db.QueryRow(c, `update animals set species=$3, name=$4, tag=$5, birth_date=$6, sex=$7, breed=$8, head_count=$9, updated_at=now()
			where id::text = $1 and nv_id = $2 returning id`, c.Param("id"), u.NvID, b.Species, b.Name, nullable(b.Tag), nullable(b.BirthDate), b.Sex, b.Breed, b.HeadCount).Scan(&id)
	}
	if err != nil {
		fail(c, http.StatusNotFound, "Animal not found")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	ok(c, http.StatusOK, gin.H{"id": id})
}

func (s *Server) deleteAnimal(c *gin.Context) {
	u := me(c)
	tag, err := s.db.Exec(c, `delete from animals where id::text = $1 and nv_id = $2`, c.Param("id"), u.NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Animal not found")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	ok(c, http.StatusOK, nil)
}

func (s *Server) addVaccination(c *gin.Context) {
	u := me(c)
	var b struct {
		Vaccine string `json:"vaccine"`
		GivenOn string `json:"given_on"`
		Note    string `json:"note"`
	}
	_ = c.ShouldBindJSON(&b)
	if !reVaccineID.MatchString(b.Vaccine) || !reDate.MatchString(b.GivenOn) || len(b.Note) > 300 {
		fail(c, http.StatusBadRequest, "Please choose the vaccine and the date")
		return
	}
	var id int64
	err := s.db.QueryRow(c, `insert into animal_vaccinations (animal_id, vaccine, given_on, note)
		select id, $3, $4, $5 from animals where id::text = $1 and nv_id = $2 returning id`, c.Param("id"), u.NvID, b.Vaccine, b.GivenOn, clean(b.Note)).Scan(&id)
	if err != nil {
		fail(c, http.StatusNotFound, "Animal not found")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	ok(c, http.StatusCreated, gin.H{"id": id})
}

func (s *Server) deleteVaccination(c *gin.Context) {
	u := me(c)
	tag, err := s.db.Exec(c, `delete from animal_vaccinations v using animals a
		where v.id::text = $1 and v.animal_id = a.id and a.id::text = $2 and a.nv_id = $3`, c.Param("vid"), c.Param("id"), u.NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Record not found")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	ok(c, http.StatusOK, nil)
}
