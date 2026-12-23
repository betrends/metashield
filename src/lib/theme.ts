// Light / dark mode, shared by the server layout and the switch.
// Default: dark, unless the visitor's phone or computer is set to light
// mode, in which case the site follows it (and keeps following it if the
// setting changes). A choice made with the sun/moon switch is saved on the
// device (localStorage) and always wins. Applied before the first paint by
// THEME_INIT_SCRIPT, so there's no flash.

export const THEME_STORAGE_KEY = "ms-theme";

export const THEME_INIT_SCRIPT = `(function(){var r=document.documentElement;try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var light=s?s==="light":!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches);if(!light)r.setAttribute("data-theme","dark")}catch(e){r.setAttribute("data-theme","dark")}})()`;
