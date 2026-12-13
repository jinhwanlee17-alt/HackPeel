import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Raycaster,Vector3} from 'three'
import {Batch} from './aquascape.js'
import {rockPreset,rockStyles,rockSettings,drawCustomRock,rockBounds,sculptRock,brushDirection} from './rock.js'

function render(rock,detail=true){
  const batch=new Batch(detail)
  drawCustomRock(batch,0,0,0,1,rock)
  return batch
}

test('rock recipes make distinct closed geometry and share bounds with both aquarium quality levels',()=>{
  const silhouettes=new Set()
  for(const style of Object.keys(rockStyles)){
    const p=rockPreset(style),b=rockBounds(p)
    silhouettes.add(b.height.toFixed(3))
    for(const detail of [false,true]){
      const batch=render(p,detail)
      assert.equal(batch.pos.length/3,detail?1538:386)
      assert.equal(batch.pos.length,batch.color.length)
      assert.equal(batch.pos.length/3,batch.uv.length/2)
      assert.equal(batch.pos.length/3,batch.motion.length/2)
      assert.ok(batch.color.every(Number.isFinite)&&batch.uv.every(Number.isFinite))
      const edges=new Map()
      for(let j=0;j<batch.index.length;j+=3)for(let k=0;k<3;k++){
        const a=batch.index[j+k],b=batch.index[j+(k+1)%3]
        const key=a<b?a+'-'+b:b+'-'+a
        edges.set(key,(edges.get(key)||0)+(a<b?1:-1))
      }
      assert.ok([...edges.values()].every(v=>v===0),'two oppositely oriented triangles meet along every edge')
      for(let k=0;k<batch.pos.length;k+=3){
        assert.ok(Math.hypot(batch.pos[k],batch.pos[k+2])<=b.radius)
        assert.ok(batch.pos[k+1]<=b.height)
      }
    }
  }
  assert.equal(silhouettes.size,Object.keys(rockStyles).length)
})

test('a picked surface can be pushed in either direction, and edits survive saves without altering the reverse face',()=>{
  const settings=rockPreset(),source=render(settings)
  const mesh=new Mesh(source.geometry())
  const raycaster=new Raycaster(new Vector3(0,.16,1),new Vector3(0,0,-1))
  const hit=raycaster.intersectObject(mesh,false)[0]
  const n=brushDirection(hit)
  assert.ok(n.z>.88)
  const push=rockPreset(),carve=rockPreset()
  sculptRock(push,n,.56,40)
  sculptRock(carve,n,.56,-40)
  assert.deepEqual(settings.cuts,[])
  const raised=render(push),cut=render(carve)
  const reverse=source.pos.findIndex((value,j)=>j%3===2&&value<-.13)
  assert.ok(reverse>=0)
  assert.equal(raised.pos[reverse],source.pos[reverse])
  assert.equal(cut.pos[reverse],source.pos[reverse])
  const front=hit.face.a*3+2
  assert.ok(raised.pos[front]>source.pos[front])
  assert.ok(cut.pos[front]<source.pos[front])
  const saved=JSON.parse(JSON.stringify(push))
  assert.deepEqual(render(saved).pos,raised.pos)
  assert.deepEqual(render(saved).color,raised.color)
  assert.deepEqual(rockSettings(saved),saved)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('custom meshes append at any position, preserve a preceding object and use stone shading',()=>{
  const settings=rockPreset('dragon')
  const before=render(settings)
  const target=new Batch(true)
  target.box(0,0,0,1,1,1,'#FFFFFF')
  const start=target.pos.length/3,count=target.index.length
  drawCustomRock(target,4,3,-2,2,settings)
  assert.ok(target.index.slice(count).every(i=>i>=start))
  for(let i=start;i<target.pos.length/3;i++){
    assert.equal(target.motion[i*2],0)
    assert.equal(target.motion[i*2+1],2)
    for(const [dim,value] of [4,3,-2].entries())assert.equal(target.pos[i*3+dim],value+before.pos[(i-start)*3+dim]*2)
  }
})

test('limits extreme strokes and tolerates missing custom-rock fields',()=>{
  const r=rockSettings({seed:Infinity,style:'constructor',width:0,height:1000,cuts:[[4,5000],[20,NaN],[Infinity,5],false]})
  assert.equal(r.style,'seiryu')
  assert.equal(r.height,140)
  assert.equal(r.width,50)
  assert.deepEqual(r.cuts,[[4,80]])
  for(const axis of [new Vector3(0,1,0),new Vector3(1,0,0)])sculptRock(r,axis,.65,10000)
  const b=rockBounds(r)
  assert.ok(b.radius<=.281&&b.height<=.501)
  assert.ok(render(r).pos.every(Number.isFinite))
  assert.deepEqual(rockBounds(),rockBounds(rockPreset()))
})
