/* ================= estado global ================= */
let S=null,B=null,TAB='co';
const SAVE='bt_fasa_campaign_v1';
/* Guardado versionado (I4): S.sv = version del formato. Las migraciones siguen siendo migrate() (idempotentes); aqui solo se
   garantiza que (1) antes de migrar se conserva una copia del guardado original, (2) un JSON corrupto o una migracion que falla
   recupera la copia en vez de perder la campana, y (3) un guardado de una version futura conserva su S.sv (SAVE_WARN='nuevo'). */
const SAVE_VER=2,SAVE_BAK=SAVE+'_bak';let SAVE_WARN=null,_bakDone=false;
function save(){try{if(S&&!(S.sv>SAVE_VER))S.sv=SAVE_VER;localStorage.setItem(SAVE,JSON.stringify(S));}catch(e){}}
function parseSave(raw){try{const s=JSON.parse(raw);return s&&typeof s==='object'&&Array.isArray(s.mechs)?s:null;}catch(e){return null;}}
function loadSave(){
  try{
    const raw=localStorage.getItem(SAVE);if(!raw)return null;
    let s=parseSave(raw);
    if(!s){const b=localStorage.getItem(SAVE_BAK),sb=b&&parseSave(b);if(sb){SAVE_WARN='recuperado';localStorage.setItem(SAVE,b);return sb;}return null;}
    if(s.sv>SAVE_VER)SAVE_WARN='nuevo';
    if(!_bakDone&&s.sv!==SAVE_VER){try{localStorage.setItem(SAVE_BAK,raw);}catch(e){}}
    _bakDone=true;return s;
  }catch(e){return null;}
}
/* restaura la copia previa a la ultima migracion; devuelve true si habia copia valida */
function restoreSaveBackup(){try{const b=localStorage.getItem(SAVE_BAK);if(!b||!parseSave(b))return false;localStorage.setItem(SAVE,b);return true;}catch(e){return false;}}
/* exporta/importa el guardado como texto (copia manual) */
function exportSave(){try{return localStorage.getItem(SAVE)||'';}catch(e){return '';}}
function importSave(txt){const s=parseSave(txt);if(!s)return false;try{localStorage.setItem(SAVE_BAK,localStorage.getItem(SAVE)||'');localStorage.setItem(SAVE,txt);return true;}catch(e){return false;}}
