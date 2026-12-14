extends Node3D

const CYAN=Color("58f8ff")*2
const GOLD=Color("ffba62")*2
const RED=Color("ff5434")*2
const IRON=Color("243248")
const PALE=Color("b1b8c2")
const Pilot=preload("res://assets/pilot.glb")
const Sentinel=preload("res://assets/warden.glb")
const Drone=preload("res://assets/drone.glb")
const Barge=preload("res://assets/barge.glb")
const Habitat=preload("res://assets/habitat.glb")
const Reactor=preload("res://assets/reactor.glb")
const Gantry=preload("res://assets/gantry.glb")
var cam=Camera3D.new()
var sky=Environment.new()
var pilot:Node3D
var boss:Node3D
var eye:Node3D
var halo:Node3D
var barge:Node3D
var drums=[]
var shuttles=[]
var claws=[]
var legs=[]
var wings=[]
var ports=[]
var records=[]
var enemies=[]
var hazards=[]
var locks=[]
var waves=[]
var tracer:MeshInstance3D
var beam:MeshInstance3D
var shell:MeshInstance3D
var materials={}
var sun=DirectionalLight3D.new()
var mist=GradientTexture2D.new()
var jets=[]
var glints=[]
var clouds=[]
var hover=0.0
var dome_light:Sprite3D

func polar(r,h,a):
 return Vector3(sin(a)*r,h,cos(a)*r)

func mount(parent,node,p=Vector3.ZERO):
 parent.add_child(node)
 node.position=p
 return node

func piece(parent,mesh,color,p,lit=true):
 var o=MeshInstance3D.new()
 o.mesh=mesh
 var id=str(color)+str(lit)
 if not materials.has(id):
  var m=StandardMaterial3D.new()
  m.albedo_color=color
  if lit: m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  else:
   m.metallic=0.54
   m.roughness=0.4
  materials[id]=m
 o.material_override=materials[id]
 return mount(parent,o,p)

func ring(parent,r,width,p,c,flat=false,lit=true):
 var mesh=TorusMesh.new()
 mesh.inner_radius=r-width
 mesh.outer_radius=r+width
 mesh.rings=80
 mesh.ring_segments=6
 var o=piece(parent,mesh,c,p,lit)
 if not flat: o.rotation.x=PI/2
 return o

func box(parent,p,size,c,lit=false):
 var m=BoxMesh.new()
 m.size=size
 return piece(parent,m,c,p,lit)

func flare(parent,p,size,c):
 var f=Sprite3D.new()
 f.texture=mist
 f.billboard=BaseMaterial3D.BILLBOARD_ENABLED
 f.shaded=false
 f.pixel_size=size/128.
 f.modulate=c
 f.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 return mount(parent,f,p)

func build():
 mount(self,cam)
 cam.current=true
 cam.near=0.16
 cam.far=2600
 var env=WorldEnvironment.new()
 add_child(env)
 env.environment=sky
 sky.background_mode=Environment.BG_COLOR
 sky.background_color=Color("eeb882")
 sky.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 sky.ambient_light_color=Color("a1c5e4")
 sky.ambient_light_energy=0.74
 sky.tonemap_mode=Environment.TONE_MAPPER_FILMIC
 sky.tonemap_exposure=1.25
 sky.fog_enabled=true
 sky.fog_light_color=Color("6894ab")
 sky.fog_density=0.00185
 sky.fog_sun_scatter=0.19
 sky.glow_enabled=true
 sky.glow_intensity=0.55
 sky.glow_bloom=0.05
 add_child(sun)
 sun.rotation_degrees=Vector3(-46,37,0)
 sun.light_color=Color("ffe2b9")
 sun.light_energy=2.3
 var rim=DirectionalLight3D.new()
 add_child(rim)
 rim.rotation_degrees=Vector3(-14,212,0)
 rim.light_color=Color("8edbff")
 rim.light_energy=1.03
 var grad=Gradient.new()
 grad.colors=PackedColorArray([Color.WHITE,Color(1,1,1,.27),Color(1,1,1,0)])
 grad.offsets=PackedFloat32Array([0,.22,1])
 mist.width=128
 mist.height=128
 mist.gradient=grad
 mist.fill=GradientTexture2D.FILL_RADIAL
 mist.fill_from=Vector2(.5,.5)
 mist.fill_to=Vector2(1,.5)
 build_city()
 pilot=mount(self,Pilot.instantiate())
 for side in [-1,1]:
  var tail="L" if side<0 else "R"
  var spar=pilot.find_child("Spar"+tail,true,false)
  spar.position=Vector3(side*.47,.47,.49)
  wings.append(spar)
  jets.append(flare(spar,Vector3(side*.26,-.78,.53),1.3,Color(.2,1,1,.62)))
  var leg=pilot.find_child("Talon"+tail,true,false)
  leg.position=Vector3(side*.26,-1.04,-.125)
  legs.append(leg)
 boss=mount(self,Sentinel.instantiate(),Vector3(0,670,0))
 eye=boss.find_child("Oculus",true,false)
 eye.position.z=72
 flare(eye,Vector3(0,0,11),97,Color(1,.23,.04,.55))
 halo=boss.find_child("Aureole",true,false)
 halo.position.z=-47
 for side in [-1,1]:
  var upper=boss.find_child("ClawWest" if side<0 else "ClawEast",true,false)
  upper.position=Vector3(side*69,22,0)
  claws.append(upper)
  claws.append(mount(boss,upper.duplicate(),Vector3(side*69,-26,0)))
 barge=mount(self,Barge.instantiate())
 barge.visible=false
 tracer=box(self,Vector3.ZERO,Vector3.ONE,CYAN,true)
 beam=box(self,Vector3.ZERO,Vector3.ONE,RED,true)
 tracer.visible=false
 beam.visible=false
 shell=ring(self,4,.08,Vector3.ZERO,CYAN,true)
 shell.visible=false
 for i in 3:
  var lock=ring(self,14,1,Vector3.ZERO,GOLD)
  lock.visible=false
  locks.append(lock)

func build_city():
 var rng=RandomNumberGenerator.new()
 rng.seed=324
 var source=Habitat.instantiate()
 var m=source if source is MeshInstance3D else source.find_children("*","MeshInstance3D",true,false)[0]
 for band in range(-1,8):
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.mesh=m.mesh
  mm.instance_count=68
  for j in 68:
   var a=j*TAU/68.+band*.017
   mm.set_instance_transform(j,Transform3D(Basis(Vector3.UP,PI+a),polar(rng.randf_range(437,459),band*124,a)))
  var o=MultiMeshInstance3D.new()
  o.multimesh=mm
  add_child(o)
 source.free()
 for i in 7:
  drums.append(mount(self,Reactor.instantiate(),Vector3(0,i*110-113,0)))
 for y in [0,275,605,907]:
  ring(self,449,23,Vector3(0,y,0),IRON,true,false)
  ring(self,426,1,Vector3(0,y-3,0),GOLD,true)
  ring(self,429,3,Vector3(0,y+9,0),PALE,true,false)
 for j in 22:
  var a=j*TAU/22
  var tower=mount(self,Gantry.instantiate(),polar(446,138+(j*151)%548,a))
  tower.rotation.y=PI+a
  var spine=box(self,polar(437,350,a),Vector3(17,1270,22),IRON)
  spine.rotation.y=a
  var strip=box(self,polar(425,351,a),Vector3(1.16,1138,1.16),GOLD,true)
  var rib=box(self,polar(287,891,a),Vector3(19,37,372),IRON)
  rib.rotation.y=a
  box(self,polar(283,871,a),Vector3(1.2,1.2,366),CYAN,true).rotation.y=a
  for k in 3:
   var x=a+.02*k
   var pipe=box(self,polar(132,174,x),Vector3(3.7,717,4.4),IRON)
   pipe.rotation.y=x
  for h in [8,206,400,532]:
   box(self,polar(121,h,a),Vector3(15,29,39),PALE).rotation.y=a
 for r in [82,109,168,294,376]:
  ring(self,r,11,Vector3(0,900,0),PALE,true,false)
  ring(self,r,1.4,Vector3(0,886,0),GOLD,true)
  ring(self,r,3,Vector3(0,-80,0),CYAN,true)
 box(self,Vector3(0,-110,0),Vector3(1400,5,1400),IRON)
 dome_light=flare(self,Vector3(0,845,0),1024,Color(1,.78,.51,.77))
 for i in 14:
  var train=mount(self,Node3D.new(),Vector3(0,69+i*53,0))
  for j in 5:
   var a=j*.04
   box(train,polar(411,0,a),Vector3(15.7,4.9,4),IRON).rotation.y=a
   box(train,polar(408.9,0,a),Vector3(14,.72,.26),CYAN if i%3 else GOLD,true).rotation.y=a
  flare(train,Vector3(0,0,408),18,Color(1,.61,.3,.7))
  shuttles.append(train)
 for k in 3:
  var a=[-.76,1.35,3.24][k]
  var anchor=mount(self,Node3D.new(),polar(437,[168,344,478][k],a))
  anchor.rotation.y=a+PI
  var sign=Label3D.new()
  sign.text="0"+str(k+1)
  sign.font=preload("res://assets/BarlowCondensed_700Bold.ttf")
  sign.font_size=200
  sign.pixel_size=.55
  sign.modulate=[CYAN,GOLD,RED][k]
  sign.outline_size=0
  mount(anchor,sign,Vector3(0,15,32))
  box(anchor,Vector3(0,14,27),Vector3(87,125,8),IRON)
  for side in [-1,1]:
   for j in 3:
    var pos=Vector3(side*(78+j*56),j*36,-j*24)
    if k==1:
     ring(anchor,39,4,pos,PALE,false,false)
     ring(anchor,32,.7,pos,GOLD)
     for r in 4:box(anchor,pos,Vector3(3,78,3),IRON).rotation.z=r*PI/4
    else:
     box(anchor,pos,Vector3(23,178,26),IRON)
     for r in 9:box(anchor,pos+Vector3(0,r*10-40,14),Vector3(21,2,1),RED if k else CYAN,true)
