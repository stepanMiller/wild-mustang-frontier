import * as T from 'three'
import {smooth} from './core.js'
import {WATER,shore} from './land.js'

// The river and creek share a water level. Render only the visible bank into a
// small texture, reuse its world-space projection as the camera moves and put
// the analytic sky back in the transparent part of the reflection.
export class Reflection{
 constructor(quality){
   this.quality=quality
   this.texture={value:null}
   this.view={value:new T.Matrix4()}
   this.strength={value:0}
   this.updated=-100
   this.origin=new T.Vector3()
   this.eye=new T.PerspectiveCamera()
   this.plane=new T.Plane()
   this.clip=new T.Vector4()
   this.corner=new T.Vector4()
   this.direction=new T.Vector3()
   this.position=new T.Vector3()
   this.aim=new T.Vector3()
   this.clear=new T.Color()
   this.passes=0
 }
 configure(quality){
   if(this.quality===quality)return
   this.target?.dispose();this.target=null;this.texture.value=null
   this.updated=-100;this.quality=quality
 }
 draw(renderer,camera,climate){
   const {scene,elapsed,stream,sky,rainField}=climate
   const at=camera.position,d=shore(at.x,at.z)
   this.strength.value=0
   if(!this.quality||d>53||at.y<WATER+.18)return
   const v=camera.getWorldDirection(this.direction)
   if(d>8&&v.x*v.x+v.z*v.z>.014){
     const range=d+23
     const ax=at.x+range*v.x,az=at.z+range*v.z
     if(shore(ax,az)>d+11&&shore(ax-v.z*d,az+v.x*d)>d&&shore(ax+v.z*d,az-v.x*d)>d)return
   }
   const detail=this.quality===2
   this.strength.value=(1-smooth(26,53,d))*(detail?.935:.869)
   const delta=elapsed-this.updated
   if(delta>=0&&delta<(detail?.072:.119)&&this.origin.distanceToSquared(at)<.74&&v.dot(this.aim)>.978)return
   if(!this.target){
      const w=detail?512:334
      this.target=new T.WebGLRenderTarget(w,Math.round(w*.655),{depthBuffer:true,stencilBuffer:false})
      this.target.texture.name='Reflected riverbank'
      this.texture.value=this.target.texture
   }
   this.origin.copy(at);this.aim.copy(v);this.updated=elapsed
   const {eye,plane,corner,clip}=this
   eye.position.copy(at)
   eye.position.y=2*WATER-at.y
   v.y=-v.y
   eye.up.setFromMatrixColumn(camera.matrixWorld,1);eye.up.y*=-1
   eye.lookAt(this.position.copy(eye.position).add(v))
   eye.updateMatrixWorld()
   eye.projectionMatrix.copy(camera.projectionMatrix)
   // Keep a border for waves and for the motion between two captures.
   eye.projectionMatrix.elements[0]*=.842;eye.projectionMatrix.elements[5]*=.827
   eye.near=camera.near;eye.far=camera.far
   this.view.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
   // Change the near plane so the reflected camera never sees the riverbed
   // or geometry on the underside of the terrain.
   plane.setComponents(0,1,0,-WATER-.018).applyMatrix4(eye.matrixWorldInverse)
   clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
   const p=eye.projectionMatrix.elements
   corner.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
   const denom=clip.dot(corner)
   if(denom<.001){this.strength.value=0;this.updated=-100;return}
   clip.multiplyScalar(2/denom)
   p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
   const prev=renderer.getRenderTarget(),bg=scene.background,rain=rainField.visible
   const renew=renderer.shadowMap.needsUpdate,shadows=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha()
   renderer.getClearColor(this.clear)
   try{
     stream.visible=sky.visible=rainField.visible=false
     scene.background=null;renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
     renderer.setRenderTarget(this.target)
     renderer.setClearColor(0,0)
     renderer.render(scene,eye)
     this.passes++
     this.cost=renderer.info.render.calls
     this.faces=renderer.info.render.triangles
   }finally{
     renderer.setRenderTarget(prev)
     renderer.setClearColor(this.clear,alpha)
     scene.background=bg;renderer.shadowMap.autoUpdate=shadows;renderer.shadowMap.needsUpdate=renew
     stream.visible=sky.visible=true;rainField.visible=rain
   }
 }
}
