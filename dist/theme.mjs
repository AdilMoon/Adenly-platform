document.documentElement.classList.add('js');
try{
 const saved=localStorage.getItem('adenly.theme')||JSON.parse(localStorage.getItem('adenly.v1'))?.preferences?.theme;
 if(saved==='dark')document.documentElement.dataset.mode='dark';
}catch{/* Storage may be restricted in private mode. */}
