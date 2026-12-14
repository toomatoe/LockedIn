"""Parametric Blender workshop. Run with blender -b --factory-startup --python-exit-code 1 --python workshop/model.py."""
from pathlib import Path
from math import sin, cos, pi, tau
import random
import bpy, bmesh
from mathutils import Vector, Matrix

root=Path(__file__).resolve().parents[1]
out=root/'native'/'assets'
(root/'dist').mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
random.seed(107)
V=Vector
def xyz(p):return V((p[0],-p[2],p[1]))
def rot(a):return Matrix.Rotation(a,3,'Y')
def rgb(s):
    return tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
def finish(name,color,metal=.4,rough=.36,light=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgb(color)
    m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF").inputs
    bs["Base Color"].default_value=rgb(color)
    bs["Metallic"].default_value=metal
    bs["Roughness"].default_value=rough
    if light:
        bs['Emission Color' if 'Emission Color' in bs else 'Emission'].default_value=rgb(color)
        bs['Emission Strength'].default_value=light
    return m
ivory=finish('Enamel','E6DFCA',.26,.29)
slate=finish('Basalt','415368',.47,.51)
night=finish('Carbon','111C28',.22,.6)
steel=finish('Titanium','8799A3',.68,.3)
brass=finish('Brushed brass','C48B48',.73,.34)
rust=finish('Vermilion','D44521',.21,.34)
teal=finish('Cryo','51FFF6',0,.21,3)
ember=finish('Plasma','FF4723',0,.22,4)
yellow=finish('Daylight','FFD498',0,.36,2.5)
glass=finish('Obsidian','0B1823',.65,.14)
clay=finish('Concrete','6A716E',.04,.84)
models=[]
def part(name,bevel=0):
    global verts,faces,indices,mats,label,edge
    verts=[];faces=[];indices=[];mats=[];label=name;edge=bevel
def raw(points,polys,m):
    if m not in mats:mats.append(m)
    i=mats.index(m);base=len(verts)
    verts.extend(xyz(p) for p in points)
    faces.extend(tuple(base+j for j in face) for face in polys)
    indices.extend([i]*len(polys))
def loft(rings,m,loop=False):
    n=len(rings[0]); l=len(rings)
    sides=[]
    for j in range(l if loop else l-1):
        a=j*n;b=(j+1)%l*n
        sides.extend((a+k,a+(k+1)%n,b+(k+1)%n,b+k) for k in range(n))
    if not loop:sides.extend([tuple(range(n)),tuple(range(n*(l-1),n*l))])
    raw([v for layer in rings for v in layer],sides,m)
def prism(p,w,h,d,m,a=0,twist=0):
    r=rot(a)@Matrix.Rotation(twist,3,'Z')
    loft([[V(p)+r@V((x*w/2,y*h/2,z*d/2)) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-1,1)],m)
def plate(points,z,depth,m,side=1,slope=0):
    loft([[(side*x,y,z+slope*x+k*depth) for x,y in points] for k in (0,1)],m)
def axis(p,q,r,m,n=12,r2=None):
    v=V(q)-V(p);a=v.normalized();u=a.orthogonal().normalized();b=a.cross(u)
    loft([[V(c)+rad*(u*cos(i*tau/n)+b*sin(i*tau/n)) for i in range(n)] for c,rad in [(p,r),(q,r if r2 is None else r2)]],m)
def pipe(p,r,h,m,n=16):
    x,y,z=p;axis((x,y-h/2,z),(x,y+h/2,z),r,m,n)
def disk(x,y,z,r,d,m,n=24):
    axis((x,y,z-d/2),(x,y,z+d/2),r,m,n)
def ring(p,r,w,d,m,n=64,flat=False):
    def v(a,t,k):
        x,y=(r+t*w/2)*sin(a),(r+t*w/2)*cos(a)
        return V(p)+V((x,k*d/2,y) if flat else (x,y,k*d/2))
    loft([[v(j*tau/n,t,k) for t,k in [(-1,-1),(1,-1),(1,1),(-1,1)]] for j in range(n)],m,True)
def shell(rows,m,n=12):
    loft([[(x+rx*cos(i*tau/n),y,z+rz*sin(i*tau/n)) for i in range(n)] for y,x,z,rx,rz in rows],m)
def close():
    geo=bpy.data.meshes.new(label);geo.from_pydata(verts,[],faces)
    for m in mats:geo.materials.append(m)
    for f,i in zip(geo.polygons,indices):f.material_index=i
    bm=bmesh.new();bm.from_mesh(geo);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(geo);bm.free()
    obj=bpy.data.objects.new(label,geo);scene.collection.objects.link(obj)
    if edge:
        b=obj.modifiers.new('Machined edges','BEVEL');b.width=edge;b.segments=2;b.limit_method='ANGLE';b.angle_limit=.65;b.use_clamp_overlap=True
        w=obj.modifiers.new('Weighted highlights','WEIGHTED_NORMAL');w.keep_sharp=True
    models.append(obj)
def export(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in models:o.select_set(True)
    bpy.context.view_layer.objects.active=models[0]
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
    col=bpy.data.collections.new(name)
    scene.collection.children.link(col)
    for o in models:
        scene.collection.objects.unlink(o);col.objects.link(o)
    models.clear()
# The player faces -Z. Hinges have local origins for in-engine flight animation.
part('Kestrel',.017)
shell([(-.56,0,0,.29,.22),(-.1,0,0,.35,.25),(.42,0,0,.54,.34),(.71,0,0,.42,.26)],night)
for i in range(4):pipe((0,-.32+i*.11,0),.31+i*.017,.052,slate)
shell([(.7,0,-.06,.2,.17),(.86,0,-.08,.34,.3),(1.15,0,-.1,.32,.31),(1.29,0,-.08,.18,.2),(1.32,0,-.05,.08,.1)],ivory,24)
shell([(.84,0,-.16,.31,.29),(.99,0,-.18,.35,.32),(1.12,0,-.12,.32,.29)],glass,24)
pipe((0,.697,0),.342,.13,rust)
prism((0,1.05,.21),.09,.33,.05,rust)
for i in range(4):prism((0,.84+i*.036,.235),.23,.017,.04,steel)
prism((0,.314,.305),.66,.73,.32,slate)
disk(0,.32,.48,.31,.16,night);ring((0,.32,.56),.26,.058,.05,brass)
disk(0,.32,.58,.186,.042,teal);disk(0,.32,.61,.09,.032,steel)
for s in [-1,1]:
    disk(.295*s,.98,-.07,.097,.24,slate)
    axis((s*.28,.89,.12),(s*.39,1.51,.24),.04,brass,8,.012)
    axis((s*.51,.48,0),(s*.68,-.12,.08),.162,slate)
    axis((s*.68,-.12,.08),(s*.73,-.57,-.22),.156,ivory,8,.105)
    axis((s*.73,-.57,-.22),(s*.71,-.71,-.32),.106,night)
    plate([(.34,.61),(.62,.72),(.898,.44),(.87,.27),(.51,.3)],-.24,.5,ivory,s)
    plate([(.31,.61),(.47,.54),(.41,.06),(.13,-.15),(.21,.09)],.39,.11,ivory,s)
    prism((s*.56,.49,.277),.15,.06,.04,rust)
    shell([(-.36,.209*s,0,.183,.19),(-.63,.236*s,0,.199,.191),(-1.04,.26*s,-.125,.137,.15)],night)
    plate([(.08,-.51),(.41,-.39),(.43,-.816),(.23,-.98),(.1,-.837)],.125,.11,ivory,s)
    disk(.258*s,-1.04,-.045,.148,.241,steel)
close()
for s,suffix in [(-1,'L'),(1,'R')]:
    part('Talon'+suffix,.012)
    shell([(0,0,0,.144,.15),(-.235,0,.063,.181,.193),(-.72,0,.17,.107,.126),(-.9,0,.2,.114,.114)],slate)
    plate([(-.14,-.15),(.16,-.098),(.14,-.513),(0,-.786),(-.113,-.5)],.212,.08,ivory,s)
    prism((0,-.39,.304),.05,.29,.037,teal)
    axis((0,-.85,.18),(0,-1.09,.034),.129,night,10,.095)
    pipe((0,-.774,.185),.135,.073,brass)
    close()
    part('Spar'+suffix,.011)
    disk(.15*s,0,0,.31,.32,night)
    for i in range(3):
        y=-i*.26;span=3.25-i*.51;z=.12-i*.135
        def blade(pts,mat,dep):plate([(x,y+h-.17*i*x) for x,h in pts],z+dep,.07 if dep==0 else .018,mat,s,.13)
        blade([(0,0),(.53,.46),(span,.92),(span-.52,.515),(.85,-.069),(.28,-.24)],ivory if i!=1 else slate,0)
        blade([(.47,.19),(span-.15,.844),(span-.62,.53),(.89,.041)],night,.084)
        blade([(.77,.207),(span-.42,.738),(span-.61,.616),(.88,.122)],teal if i else rust,.109)
        for k in range(4):
            x=.77+.186*k
            blade([(x,.13+x*.15),(x+.045,.12+x*.15),(x+.131,-.04+x*.15),(x+.087,-.05+x*.15)],brass,.134)
    axis((.28*s,.181,.26),(.25*s,-.661,.44),.23,night,16,.16)
    pipe((.26*s,-.58,.43),.197,.091,brass)
    pipe((.26*s,-.68,.44),.163,.087,teal)
    axis((.26*s,-.711,.44),(.24*s,-1.19,.51),.131,teal,12,.016)
    close()
export('pilot')
# Modular, stepped archways and housing blocks follow the inside of the vault.
part('Tenement')
prism((0,0,-13),39,126,24,slate)
for i in range(6):
    y=i*20-53
    prism((0,y,1),37,18,6,night)
    prism((0,y+8,2),40,1.7,10,clay)
    for k in range(3):
        for n in range(6):
            if random.random()<.63:prism((-14+5.6*n,y-6+k*4.4,4.05),random.uniform(1.3,4),.91,.18,random.choice([teal,yellow,yellow]))
    prism((12,y,5),6,14,3,slate)
    prism((-15,y,4.5),2.4,17,2.2,clay)
for s in [-1,1]:
    prism((s*19,1,5),2,122,5,steel)
    pipe((s*17,0,7),.79,124,brass,8)
prism((16,3,7),.36,87,.44,teal)
close();export('habitat')
part('Gantry',.16)
for s in [-1,1]:
    prism((s*26,0,-3),12,144,19,clay)
    prism((s*26,16,6),7,84,13,slate)
    prism((s*26,15,12.7),1.1,67,1,yellow)
    for j in range(6):prism((s*26,j*21-54,5),15,3,17,night)
    axis((s*27,-61,6),(s*13,-24,28),2.4,steel)
    pipe((s*33,0,0),1.8,122,brass)
    for j in range(3):prism((s*(4+j*5),0,8),3,82-j*9,9,steel)
prism((0,0,0),48,79,17,night)
for i in range(18):prism((0,i*3-24,14),29,.68,1.1,brass if i%4 else yellow)
prism((0,-26,14),60,6,36,slate)
prism((0,-24,32),48,.6,.54,teal)
close();export('gantry')
part('Drum')
pipe((0,0,0),89,110,night,72)
for i in range(48):
    a=tau*i/48
    for r,y,w,h,d,m in [(91,0,9,108,6,slate),(95,0,1,99,2,teal),(98,-38,11,21,5,steel),(101,-33,8,1,2,yellow),(110,18,9,14,11,night),(116,17,7,.69,1,yellow)]:
        prism((r*sin(a),y,r*cos(a)),w,h,d,m,a)
    if i%3==0:pipe((99*sin(a),0,99*cos(a)),3.7,109,steel,10)
for h,r,m in [(7,108,brass),(11,109,steel),(24,111,clay),(27,109,teal),(32,105,night)]:
    ring((0,h,0),r,7,2,m,96,True)
close();export('reactor')
# The Warden: cathedral-scale turbine with split ceramic masks.
part('Bastion',.33)
shell([(-109,0,0,20,24),(-62,0,0,45,46),(-35,0,0,60,52),(12,0,0,72,57),(49,0,0,48,38),(59,0,0,23,20)],night,40)
for j in range(7):ring((0,-47-j*8,0),53-4*j,6,3,brass if j%2 else steel,48,True)
for i in range(4):ring((0,0,43+i*6),48-i*5,6,8,[steel,night,brass,ivory][i],72)
disk(0,0,63,31,10,glass,64)
ring((0,0,69),26,1.1,2,ember,84)
for s in (-1,1):
    def mask(mat,pts,z,d):plate(pts,z,d,mat,s,-.27)
    mask(ivory,[(0,42),(24,64),(45,66),(87,119),(68,41),(34,19)],44,18)
    mask(brass,[(14,42),(40,63),(79,105),(63,53),(38,30)],63,2)
    mask(night,[(23,45),(41,61),(68,89),(54,54),(39,36)],66,2)
    mask(ivory,[(31,24),(66,45),(79,21),(46,-22),(13,-59),(14,-34),(34,-7)],60,15)
    mask(slate,[(36,15),(77,34),(60,7),(24,-27)],76,2)
    mask(ember,[(34,8),(62,23),(48,9),(29,-5)],79,1)
    mask(brass,[(4,-35),(27,-42),(8,-84)],49,13)
    for k in range(6):
        mask(steel if k%2 else brass,[(46,27-9*k),(91,68-17*k),(135,83-22*k),(98,52-17*k),(61,13-9*k)],-16-k*1.7,7)
    for k in range(6):
        prism((s*(32+k*3),45+k*3,61-.82*k),1.6,6,3,brass,0,-s*.37)
    for y in (22,-26):
        disk(69*s,y,7,19,33,steel)
        disk(69*s,y,25,13,5,night)
        ring((69*s,y,29),9,2,3,ember)
close()
part('Oculus',.12)
disk(0,0,0,21,7,ember,64)
disk(0,0,4,15,1.7,night,48)
ring((0,0,6),14,1.3,1.5,yellow)
for i in range(16):
    a=tau*i/16
    prism((sin(a)*11,cos(a)*11,6),3,4,2,brass,0,-a+.23)
plate([(0,12),(3,0),(0,-12),(-3,0)],6,2,yellow)
close()
part('Aureole')
for r,w,c in [(94,3,brass),(99,1,ember),(112,11,night),(119,2,yellow),(129,4,steel)]:ring((0,0,0),r,w,5,c,128)
for j in range(120):
    a=j*tau/120
    for r,w,h,z,c in [(113,3,15 if j%4 else 37,4,brass),(112,1,10,6,yellow)]:
        prism((r*sin(a),r*cos(a),z),w,h,3,c,0,-a)
close()
for s,tag in [(-1,'West'),(1,'East')]:
    part('Claw'+tag,.29)
    axis((0,0,0),(s*49,0,0),10,slate)
    plate([(8,10),(31,18),(65,8),(51,-12),(18,-14)],0,14,ivory,s)
    disk(s*51,0,9,13,15,night)
    ring((s*51,0,18),9,1.3,2,brass)
    for j in range(6):prism((s*(13+j*4),0,15),1.6,15,2,slate,0,s*.2)
    plate([(53,9),(102,13),(121,1),(83,-12),(61,-10)],-4,12,brass,s)
    for j in (-1,0,1):
        y=j*7
        axis((s*97,y,4),(s*116,y*2,16),4,steel)
        axis((s*116,y*2,16),(s*119,y*2,37),4,ivory,8,.5)
    close()
export('warden')
part('Harrier',.055)
disk(0,0,0,2.9,4,slate)
disk(0,0,2.2,2,1,glass)
ring((0,0,2.74),1.45,.25,.15,ember)
disk(0,0,2.81,.73,.3,ember)
for s in [-1,1]:
    plate([(1,1),(6,4),(9,4),(5,-2),(1,-1)],-1,2,steel,s)
    plate([(3,1),(8,3),(6,1),(4,0)],1.2,.15,ember,s)
    pipe((s*5,0,0),1,2,night)
close();export('drone')
part('Lifeline',.11)
prism((0,0,0),13,8,32,night)
prism((0,4,0),11,4,25,ivory)
prism((0,5,-6),11.5,1.6,14,glass)
prism((0,5.3,-6),11.6,.41,15,teal)
for s in [-1,1]:
    for k in range(5):
        prism((s*7,.5,k*6-12),4,10,5.8,rust if k%3 else brass)
        for j in range(3):prism((s*9.1,2*j,k*6-12),.3,.58,4,steel)
    prism((s*7,-3,0),4.6,.44,30,teal)
    disk(s*6,0,16,3,4,steel)
    disk(s*6,0,18,2,1,teal)
    pipe((s*4,8,6),.21,7,steel)
close();export('barge')
# Organize the editable master into non-overlapping collections.
for i,name in enumerate(['pilot','habitat','gantry','reactor','warden','drone','barge']):
    col=bpy.data.collections[name]
    for o in col.objects:
        if name=='pilot':
            sign=1 if o.name.endswith('R') else -1
            if 'Spar' in o.name:o.location=xyz((sign*.47,.47,.49))
            if 'Talon' in o.name:o.location=xyz((sign*.26,-1.04,-.125))
        if name=='warden':
            if 'Claw' in o.name:o.location=xyz((69 if 'East' in o.name else -69,22,0))
            if o.name=='Oculus':o.location=xyz((0,0,72))
            if o.name=='Aureole':o.location=xyz((0,0,-47))
        o.location.x+=[0,85,174,391,761,-24,-58][i]
bpy.ops.wm.save_as_mainfile(filepath=str(root/'dist'/'HollowSun.blend'),compress=True)
