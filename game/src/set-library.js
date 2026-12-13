import { $,icon,btn,data,esc,save,toast } from './shared.js'
import { lookup } from './catalog.js'
import { preview } from './previews.js'
import { collectPieces,starterSets,placeSet,setIssue } from './piece-sets.js'

export function nameSet(layout){
  const pieces=collectPieces(layout.editor.a,layout.members)
  layout.editor.app.show('Save a set',`<p>Keep ${pieces.length===1?'this piece':'these '+pieces.length+' pieces together'} to reuse in any home on this device.</p>
    <input id="setName" class="wide" value="My garden ${(data.sets?.length||0)+1}" maxlength="34" aria-label="Set name">
    <div class="row bottom-actions"><button class="light" data-act="close">Cancel</button><button data-act="saveSet" class="primary">${icon('BookMarked',17)} Save set</button></div>`)
  const field=$('#setName')
  field.select()
  field.onkeydown=e=>{if(e.key==='Enter')saveSet(layout)}
}

export function saveSet(layout){
  const name=$('#setName')?.value.trim()
  if(!name){$('#setName')?.focus();return}
  data.sets??=[]
  data.sets.unshift({name,pieces:collectPieces(layout.editor.a,layout.members)})
  if(!save()){data.sets.shift();return}
  layout.editor.app.close()
  toast('Saved to My sets')
}

const list=()=>[...data.sets||[],...starterSets]
export function library(layout){
  const {editor}=layout
  const count=data.sets?.length||0
  const card=(set,i)=>{
    const warning=setIssue(editor.a,set,data.settings.safe)
    const valid=Array.isArray(set.pieces)?set.pieces.filter(p=>['plants','decor'].includes(p?.cat)&&lookup(p.cat,p.id)):[]
    const names=[...new Set(valid.map(p=>lookup(p.cat,p.id).name))]
    const featured=valid.slice(0,4).reverse().map(({cat,id})=>preview(cat,lookup(cat,id))).join('')
    return `<div class="set-row">
      <button class="use-set" data-act="placeSet:${i}" ${warning?'disabled':''}>
        <span class="set-art">${featured}</span>
        <span><b>${esc(set.name)}</b><small>${valid.length} ${valid.length===1?'piece':'pieces'} · ${esc(names.join(' · '))}</small>${warning?`<small class="set-issue">${esc(warning)}</small>`:''}</span>
        ${icon('Plus',17)}
      </button>
      ${i<count?btn('forgetSet:'+i,'Trash2','Delete '+set.name,'ghost circle',17):''}
    </div>`
  }
  const items=list()
  editor.app.show('My sets',`<p>Tap a set to add it. Drag the group together, or ungroup it to change individual pieces.</p>
    ${count?`<div class="set-label">Saved in all homes</div>${items.slice(0,count).map(card).join('')}`:''}
    <div class="set-label">Starter sets</div>${items.slice(count).map((s,i)=>card(s,i+count)).join('')}`,'sets','set-sheet')
}

export function insertSet(layout,index){
  const set=list()[index],{editor}=layout
  if(!set||setIssue(editor.a,set,data.settings.safe))return
  const next=structuredClone(editor.a),key=placeSet(next,set)
  editor.app.close()
  layout.mode='hand'
  editor.change(next,key)
}

export function forgetSet(layout,index,confirmed=false){
  const set=data.sets?.[index]
  if(!set)return
  if(!confirmed)return layout.editor.app.show('Delete this set?',`<p>Remove “${esc(set.name)}” from My sets? Pieces already in your aquariums will stay in place.</p>
    <div class="row bottom-actions"><button data-act="sets" class="light">Cancel</button><button data-act="deleteSet:${index}" class="danger">Delete</button></div>`)
  data.sets.splice(index,1)
  if(!save())data.sets.splice(index,0,set)
  library(layout)
}
