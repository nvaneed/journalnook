function quickWrite(){
  go('Today');
}

// Small line illustrations give each workspace its own mark.
const workspaceMarks={
  Journal:'<path d="M8 21q20-8 37 3 17-11 37-3v47q-20-7-37 3-17-10-37-3z M45 24v47 M14 29q13-4 24 2m-24 6q13-4 24 2m-24 6q13-4 24 2 M52 31q11-6 23-3m-23 12q11-6 23-3m-23 12q11-6 23-3"/>',
  Habits:'<path d="M43 74V27m0 32C17 61 11 44 12 34c20-1 31 9 31 25zm0-15c24 2 33-16 32-27-19 0-32 13-32 27zm0-9C29 25 32 13 39 6c9 8 13 19 4 29z"/>',
  Academics:'<path d="m5 34 40-20 40 20-40 19z M20 43v17q24 17 50 0V43 M81 37v27m-3 4 3-6 3 6 M14 35l31-15 28 14"/>',
  Communication:'<path stroke-width="5" d="M9 38v10m9-18v25m9-35v44m9-50v57m9-45v33m9-27v20m9-31v41m9-37v33m9-23v13"/>',
  Projects:'<path d="m12 51 32-16 33 16-33 17z M12 51v8l32 17 33-17v-8 M44 68v8 M12 38l32-16 33 16-33 17z M12 25 44 9l33 16-33 17z"/>',
  'Embedded Skill':'<rect x="23" y="21" width="44" height="44" rx="6"/><rect x="31" y="29" width="28" height="28" rx="3"/><path d="M32 11v10m12-10v10m12-10v10M32 65v11m12-11v11m12-11v11M12 30h11m-11 13h11m-11 13h11m44-26h11m-11 13h11m-11 13h11"/>',
  Resources:'<path d="M13 22h23l9 9h32v39H13z M20 22V14h29l7 8h17v9 M20 44h49m-49 7h35"/>'
};
