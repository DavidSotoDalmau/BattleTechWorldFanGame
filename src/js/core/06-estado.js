/* ================= estado global ================= */
let S=null,B=null,TAB='co';
const SAVE='bt_fasa_campaign_v1';
function save(){try{localStorage.setItem(SAVE,JSON.stringify(S));}catch(e){}}
function loadSave(){try{const s=localStorage.getItem(SAVE);return s?JSON.parse(s):null;}catch(e){return null;}}

