// Light / dark mode, shared by the server layout and the switch.
// The choice is saved on the device (localStorage) and applied before the
// first paint by THEME_INIT_SCRIPT, so there's no white flash. Default: light.

export const THEME_STORAGE_KEY = "ms-theme";

export const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;
