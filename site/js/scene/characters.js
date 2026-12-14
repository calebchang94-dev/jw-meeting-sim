import * as T from 'three'
import {GLTFLoader} from '../../vendor/three-addons/GLTFLoader.js'
import {MeshoptDecoder} from '../../vendor/three-addons/meshopt_decoder.module.js'
import {clone} from '../../vendor/three-addons/SkeletonUtils.js'
import {mergeGeometries,mergeVertices} from '../../vendor/three-addons/BufferGeometryUtils.js'

// Model, height in metres, skin, hair and the names used by the GLB primitives.
// On the suits Black includes the trousers, and Details is the tie and buckle.
const outfits=[
  ['Suit_Male',1.80,0xecba88,0x211f27,{Black:0x253d60,Shirt:0xfffcf2,Details:0xbb3952}],
  ['Suit_Female',1.66,0x975639,0x291b20,{Black:0x337977,Shirt:0xffeedb,Details:0xffcb85}],
  ['OldClassy_Male',1.74,0xce8d61,0xd3ced0,{Shirt:0xf9e9d1,Pants:0x474250,Detail:0x86483e}],
  ['Doctor_Female_Young',1.69,0xffd3aa,0x86412d,{Main:0xa54c63,Black:0xffedcc,Brown:0x5c3549}],
  ['Suit_Male',1.77,0x80452f,0x211d21,{Black:0x3d404d,Shirt:0xd2ebff,Details:0x318694}],
  ['Casual2_Female',1.61,0xd99467,0x492d28,{Shirt:0xe29870,Pants:0x773f51}],
  ['Suit_Male',1.83,0xd09063,0x412822,{Black:0x211f2b,Shirt:0xfffcf6,Details:0x5978bb}],
  ['OldClassy_Female',1.60,0xe7ac80,0xaba9b2,{Shirt:0xe4c2df,Pants:0x614467,Detail:0x875d85}],
  ['Casual2_Male',1.74,0xf8c698,0x402723,{Shirt:0xb9d6db,Pants:0x333545}],
  ['Suit_Female',1.70,0xf4bf8a,0x201c25,{Black:0x815078,Shirt:0xffeadb,Details:0xf9bb85}],
  ['Suit_Male',1.79,0xf7c79f,0x835338,{Black:0x56403b,Shirt:0xe4f1ff,Details:0xc48542}],
  ['Casual_Female',1.63,0x75402e,0x241c20,{Shirt:0x619992,Pants:0x326164}],
  ['OldClassy_Male',1.76,0xf4c096,0xf4f1e6,{Shirt:0xc4d7ec,Pants:0x333c52,Detail:0x445b73}],
  ['Doctor_Female_Young',1.67,0xd7996c,0xe5b369,{Main:0x527299,Black:0xfff3e2,Brown:0x374160}]
]

// The original proportions put the knees only 27 cm off the ground. Lengthen
// the legs in bone space and move the corresponding animation pivots with them.
// Feet are independent children of Bone, not children of the shins.
const legLength=2.2
function prepareClip(clip){
  clip.tracks=clip.tracks.filter(track=>!track.name.endsWith('.scale'))
  for(const track of clip.tracks){
    if(!/^(Body_1|Foot[LR]|LowerLeg[LR])\.position$/.test(track.name))continue
    const v=track.values
    for(let i=0;i<v.length;i+=3){
      v[i+1]*=legLength
      v[i+2]*=legLength
    }
  }
  if(clip.name==='Walk'){
    // Flatten the longer shoes as each foot plants. Both tracks are sampled
    // at the same frame rate in this pack.
    const flat=new T.Quaternion(0,Math.SQRT1_2,Math.SQRT1_2,0)
    const q=new T.Quaternion()
    for(const foot of ['FootL','FootR']){
      const pos=clip.tracks.find(t=>t.name===foot+'.position').values
      const rot=clip.tracks.find(t=>t.name===foot+'.quaternion').values
      for(let i=0;i<pos.length/3;i++){
        const tilt=T.MathUtils.clamp((pos[3*i+1]-.05)*2.2,0,1)
        q.fromArray(rot,4*i).slerp(flat,1-tilt).toArray(rot,4*i)
      }
    }
  }
  return clip.optimize()
}

// The original feet taper to a point. Widen the two lowest rings of Skin
// into shoes in the foot's local space (+Y forward, +Z up).
function shoes(g,skeleton){
  const {position,skinIndex,skinWeight}=g.attributes
  const v=new T.Vector3()
  for(const side of ['L','R']){
    const index=skeleton.bones.indexOf(skeleton.getBoneByName('Foot'+side))
    const inverse=skeleton.boneInverses[index],bind=inverse.clone().invert()
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>-.91||(position.getX(i)>0)!==(side==='L'))continue
      v.fromBufferAttribute(position,i).applyMatrix4(inverse)
      const sole=v.z<0
      v.x*=sole?2.6:1.85
      v.y=v.y*3.85+.14
      v.z=sole?-.04:.08
      v.applyMatrix4(bind)
      v.clampScalar(-1,1) // normalized Int16 positions
      position.setXYZ(i,v.x,v.y,v.z)
      skinIndex.setXYZW(i,index,0,0,0)
      skinWeight.setXYZW(i,1,0,0,0)
    }
  }
}

function template(root,material,clips){
  const parts=[],geometries=[],ranges=[]
  root.traverse(node=>{if(node.isSkinnedMesh)parts.push(node)})
  const mesh=parts[0]
  for(const part of parts){
    const {name,color}=part.material
    if(part!==mesh)part.removeFromParent()
    if(name==='Hat')continue
    // Weld split face normals within each material, preserving skin weights.
    part.geometry.deleteAttribute('normal')
    const g=mergeVertices(part.geometry)
    if(name==='Skin')shoes(g,mesh.skeleton)
    geometries.push(g)
    ranges.push({name,color,count:g.attributes.position.count})
  }
  mesh.geometry=mergeGeometries(geometries)
  mesh.geometry.computeVertexNormals()
  mesh.material=material
  const skeleton=mesh.skeleton
  const stretch=new T.Matrix4().makeScale(1,legLength,1)
  skeleton.boneInverses=skeleton.boneInverses.map((inverse,i)=>
    /Leg[LR]$/.test(skeleton.bones[i].name)?inverse.clone().premultiply(stretch):inverse)
  root.getObjectByName('Head').scale.setScalar(.74)

  // Sample the animated vertices, since the packed bind pose isn't standing.
  const mixer=new T.AnimationMixer(root)
  mixer.clipAction(clips.Idle).play()
  mixer.update(clips.Idle.duration*.25)
  root.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(root,true)
  // A fixed local bound also covers the backwards sit and the full walking
  // stride. This lets Three skip people behind the camera without reskinning.
  mesh.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  mesh.boundingSphere.radius+=.6
  mixer.stopAllAction()
  const sit=mixer.clipAction(clips.SitDown).setLoop(T.LoopOnce,1)
  sit.clampWhenFinished=true
  sit.play()
  mixer.update(clips.SitDown.duration)
  const hips=root.getObjectByName('Hips').getWorldPosition(new T.Vector3())
  return {root,height:bounds.max.y-bounds.min.y,hips,ranges}
}

// Only the baked colour buffer differs between outfits of the same model.
function dress(model,colors){
  const root=clone(model.root)
  const mesh=root.getObjectByProperty('isSkinnedMesh',true)
  const g=new T.BufferGeometry()
  g.setIndex(mesh.geometry.index)
  g.attributes={...mesh.geometry.attributes}
  const {position}=g.attributes
  const rgb=new Float32Array(position.count*3)
  const shoe=new T.Color(0x30262a),trousers=new T.Color(colors.Pants)
  let vertex=0
  for(const {name,color,count} of model.ranges){
    const tint=colors[name]===undefined?color:new T.Color(colors[name])
    for(let i=0;i<count;i++,vertex++){
      let c=tint
      if(name==='Skin'&&position.getY(vertex)<-.5){
        c=position.getY(vertex)<-.8?shoe:trousers
      }
      c.toArray(rgb,vertex*3)
    }
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  mesh.geometry=g
  return root
}

export async function loadCharacters(){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const models=new Map()
  await Promise.all([...new Set(['anims',...outfits.map(([name])=>name)])].map(async name=>{
    const url=new URL('../../models/'+name+'.glb',import.meta.url)
    models.set(name,await loader.loadAsync(url.href))
  }))
  const clips={}
  for(const clip of models.get('anims').animations){
    if(['Idle','Walk','SitDown','StandUp'].includes(clip.name))clips[clip.name]=prepareClip(clip)
  }
  const material=new T.MeshLambertMaterial({vertexColors:true})
  const templates=new Map()
  const variants=outfits.map(([name,height,Skin,Hair,clothing])=>{
    if(!templates.has(name))templates.set(name,template(models.get(name).scene,material,clips))
    const model=templates.get(name)
    const root=dress(model,{Skin,Hair,Belt:0x423238,...clothing})
    return {root,hips:model.hips,metres:height,height:model.height}
  })
  return (index,variation)=>{
    const variant=variants[index%variants.length]
    const root=clone(variant.root)
    const scale=(variant.metres+variation)/variant.height
    root.scale.setScalar(scale)
    const mixer=new T.AnimationMixer(root)
    const bone=name=>root.getObjectByName(name)
    // Each planted foot travels from +.63 to -.46 along Z per half-cycle.
    const stride=2*1.09*legLength*scale
    return {root,mixer,clips,scale,hips:variant.hips,head:bone('Head'),stride,
      body:bone('Body_1'),shins:[bone('LowerLegL'),bone('LowerLegR')],feet:[bone('FootL'),bone('FootR')],
      arm:bone('UpperArmR'),forearm:bone('LowerArmR'),hand:bone('FistR')}
  }
}
