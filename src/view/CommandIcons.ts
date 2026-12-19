// Hand-authored 16×16 glyphs for the horizontal command bar.
const icons:Record<string,string>={
 build:'<path fill="#e5af4e" d="M3 6h10v8H3z"/><path fill="#963d2a" d="M1 7l1-2 5-3h2l5 3 1 2z"/><path d="M6 14V9h4v5" fill="#683a29"/>',
 heroes:'<path fill="#b04b33" d="M2 14v-3l6-3 6 3v3z"/><path fill="#efbb79" d="M5 4h6v4L8 10 5 8z"/><path fill="#305a59" d="M3 5l2-3h6l2 3z"/>',
 overview:'<path fill="#f3d690" d="M3 2h10v12H3z"/><path d="M2 2h12M2 14h12M5 5h6M5 8h6M5 11h4"/>',
 save:'<path fill="#4d7885" d="M2 2h10l2 2v10H2z"/><path fill="#fff4ce" d="M5 2h6v4H5zM4 9h8v5H4z"/>',
 load:'<path fill="#b08142" d="M1 3h5l2 2h5v8H1z"/><path fill="#f2d27d" d="M1 13l2-6h12l-2 6z"/>',
 help:'<path fill="#f1d9a1" d="M1 3l7 2 7-2v10l-7 1-7-1z"/><path d="M8 5v9M4 7l2 1m4 0 2-1"/>',
 grid:'<path fill="#94b882" d="M1 8l7-5 7 5-7 5z"/><path d="M5 6l6 4m0-4-6 4"/>'
};
export function addCommandIcons(){
 for(const button of Array.from(document.querySelectorAll<HTMLButtonElement>('#toolbar button'))){
  const key=button.dataset.action||button.id;
  if(icons[key])button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 16 16" stroke="#392f23" stroke-linejoin="round" fill="none">'+icons[key]+'</svg>');
 }
}
