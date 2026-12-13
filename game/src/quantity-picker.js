import {icon,clamp} from './shared.js'
import './quantity-picker.css'

// Keep the draft in the open dialog. Only its original confirmation button
// commits the chosen number, using the same path as a single placement.
export function quantityPicker(actions,slots,onChange){
  if(slots<2)return
  const submit=actions.querySelector('[data-act^="add:"],[data-rock="apply"]')
  const stamp=actions.querySelector('[data-act^="stamp:"]')
  const label=submit.lastChild,original=label.textContent
  const group=document.createElement('div')
  group.className='piece-quantity'
  group.innerHTML=`
    <button data-multi="toggle" aria-expanded="false" aria-controls="piece-count">
      ${icon('Copy',17)} Add multiple
      <span aria-live="polite"></span>${icon('ChevronDown',17)}
    </button>
    <div id="piece-count" hidden>
      <div class="piece-stepper">
        <button aria-label="Decrease quantity" data-step="-1">${icon('Minus',17)}</button>
        <input aria-label="Quantity to add" type="number" inputmode="numeric" min="1" max="${slots}" step="1" required value="${Math.min(5,slots)}">
        <button aria-label="Increase quantity" data-step="1">${icon('Plus',17)}</button>
      </div>
      <div class="piece-presets">
        ${[3,5,10,slots].filter((n,i,list)=>n<=slots&&list.indexOf(n)===i).map(n=>
          `<button data-amount="${n}" aria-label="Set quantity to ${n}">${n===slots?'Max':n}</button>`).join('')}
      </div>
    </div>`
  actions.before(group)
  const toggle=group.querySelector('[data-multi]')
  const note=toggle.querySelector('span')
  const row=group.querySelector('#piece-count')
  const field=row.querySelector('input')
  const [minus,plus]=row.querySelectorAll('[data-step]')
  const choices=row.querySelectorAll('[data-amount]')
  function sync(){
    const qty=row.hidden?1:field.valueAsNumber
    const valid=Number.isInteger(qty)&&qty>=1&&qty<=slots
    note.textContent=valid?slots+' spots left':'Enter 1–'+slots
    field.setAttribute('aria-invalid',String(!valid))
    group.classList.toggle('invalid',!valid)
    minus.disabled=valid&&qty===1
    plus.disabled=valid&&qty===slots
    for(const b of choices)b.setAttribute('aria-pressed',String(Number(b.dataset.amount)===qty))
    submit.disabled=!valid
    label.textContent=row.hidden?original:!valid?'Set quantity':
      'Add '+qty+(stamp?' to layout':qty===1?' rock':' rocks')
    onChange(qty)
  }
  toggle.onclick=()=>{
    row.hidden=!row.hidden
    toggle.setAttribute('aria-expanded',String(!row.hidden))
    if(stamp)stamp.hidden=!row.hidden
    sync()
    if(!row.hidden)submit.scrollIntoView({block:'nearest'})
  }
  row.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const n=Math.round(field.valueAsNumber)||0
    field.value=button.dataset.amount||clamp(n+Number(button.dataset.step),1,slots)
    sync()
  }
  field.oninput=sync
  field.onfocus=()=>field.select()
  field.onkeydown=e=>{
    if(e.key==='Enter'){
      e.preventDefault()
      if(!submit.disabled)submit.click()
    }
  }
  sync()
}
