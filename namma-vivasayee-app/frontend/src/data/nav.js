import { ICalendar, IFlame, IGrid, IHome, IInfo, IPhone, ISprout, ITag } from "../components/Icons.jsx";

// Pages in the main menu. `locked: true` pages ask the visitor to log in or sign up first.
// `menu` describes the dropdown (mega menu) under each item; links carry router state that the page reads.
export const NAV = [
  { path: "/", key: "navDashboard", icon: IHome, locked: false },
  { path: "/trending", key: "navTrending", descKey: "modTrending", icon: IFlame, locked: true, tone: "green", menu: "trending" },
  { path: "/farming", key: "navFarming", descKey: "modFarming", icon: ISprout, locked: true, tone: "green", menu: "farming" },
  { path: "/book-slot", key: "navBookSlot", descKey: "modBookSlot", icon: ICalendar, locked: true, tone: "yellow", menu: "slots" },
  { path: "/sevai", key: "navSevai", descKey: "modSevai", icon: IGrid, locked: false, tone: "green", menu: "sevai" },
  { path: "/promotions", key: "navPromotions", descKey: "modPromotions", icon: ITag, locked: true, tone: "yellow", menu: "promos" },
  { path: "/about", key: "navAbout", descKey: "modAbout", icon: IInfo, locked: false, tone: "white" },
  { path: "/contact", key: "navContact", descKey: "modContact", icon: IPhone, locked: false, tone: "white" },
];

export const MODULES = NAV.filter((n) => n.path !== "/");

export const TRENDING_VIEWS = [
  { view: "all", key: "tvAll" },
  { view: "farmer", key: "tvFarmers" },
  { view: "manufacturer", key: "tvManufacturers" },
  { view: "following", key: "tvFollowing" },
];
