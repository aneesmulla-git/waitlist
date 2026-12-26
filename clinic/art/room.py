# Draws the reception picture with Blender (pip install bpy scikit-image):
#   python room.py room out.png 1500 1070 64 "#A9BFB0" "#1C4037"     (size, quality, soft tint, strong colour)
import bpy,sys,math,numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes
kind,out,W,H,S=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; C=bpy.context.collection
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ell(X,Y,Z,c,r):
    p=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); q=np.sqrt(((X-c[0])/r[0]**2)**2+((Y-c[1])/r[1]**2)**2+((Z-c[2])/r[2]**2)**2)+1e-9
    return p*(p-1)/q
def cone(X,Y,Z,a,b,ra,rb):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/d.dot(d),0,1)
    return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def mesh(f,name,lo,hi,n=190):
    ax=[np.linspace(lo[i],hi[i],n,dtype=np.float32) for i in range(3)]
    v,fa,_,_=marching_cubes(f(*np.meshgrid(*ax,indexing='ij')),0,spacing=[a[1]-a[0] for a in ax]); v=v+np.array(lo)
    m=bpy.data.meshes.new(name); m.from_pydata(v.tolist(),[],fa[:,::-1].tolist()); m.update()
    o=bpy.data.objects.new(name,m); C.objects.link(o); s=o.modifiers.new('s','SMOOTH'); s.iterations=6; s.factor=.5
    for p in m.polygons: p.use_smooth=True
    return o
def tooth(X,Y,Z):
    a=np.maximum(np.abs(X)/1.12,0);
    d=(((np.abs(X)/1.13)**2.8+(np.abs(Y)/1.02)**2.8+(np.abs(Z-.75)/.86)**2.6)**(1/2.7)-1)*.85
    for x,y,z in [(-.6,-.5,1.3),(.6,-.5,1.34),(-.58,.5,1.36),(.62,.5,1.3)]: d=smin(d,ell(X,Y,Z,(x,y,z),(.5,.48,.46)),.22)
    d=-smin(-d,ell(X,Y,Z,(0,0,1.95),(.62,.5,.42)),.28)
    for x,y in [(-.55,-.45),(.55,-.45),(-.52,.48),(.56,.46)]:
        r=smin(cone(X,Y,Z,(x,y,.35),(x*1.32,y*1.25,-.75),.5,.33),cone(X,Y,Z,(x*1.32,y*1.25,-.75),(x*1.12,y*1.15,-1.75),.33,.1),.12); d=smin(d,r,.2)
    return d
def heart(X,Y,Z):
    x=np.abs(X); d=smin(cone(x,Y,Z,(.56,0,.55),(.03,0,-.98),.66,.17),cone(x,Y,Z,(.56,0,.55),(.3,0,.05),.66,.6),.12)
    return smin(d,cone(-X,Y,Z,(.56,0,.55),(.03,0,-.98),.66,.17),.16)
def plus(X,Y,Z):
    def bx(hx,hz): 
        q=[np.abs(X)-hx,np.abs(Y)-.2,np.abs(Z)-hz]; return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-.27
    return smin(bx(1.12,.2),bx(.2,1.12),.12)
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def srgb(h): return tuple((lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in (1,3,5))+(1,)
def pearl(lo,hi,tint):
    m=bpy.data.materials.new('pearl'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; o=n['Material Output']; p=n['Principled BSDF']
    p.inputs['Base Color'].default_value=srgb('#F6F1E6'); p.inputs['Subsurface Weight'].default_value=.35; p.inputs['Subsurface Radius'].default_value=(.3,.25,.2); p.inputs['Roughness'].default_value=.16; p.inputs['Coat Weight'].default_value=.6; p.inputs['Coat Roughness'].default_value=.04
    g=n.new('ShaderNodeBsdfPrincipled'); g.inputs['Base Color'].default_value=srgb(tint); g.inputs['Transmission Weight'].default_value=1; g.inputs['Roughness'].default_value=.07; g.inputs['IOR'].default_value=1.33
    ge=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=lo; r.inputs['From Max'].default_value=hi
    x=n.new('ShaderNodeMixShader'); l.new(ge.outputs['Position'],s.inputs[0]); l.new(s.outputs['Z'],r.inputs['Value']); l.new(r.outputs[0],x.inputs[0]); l.new(g.outputs[0],x.inputs[1]); l.new(p.outputs[0],x.inputs[2]); l.new(x.outputs[0],o.inputs['Surface']); return m
chrome=mat('chrome',Base_Color=srgb('#E9E6DE'),Metallic=1,Roughness=.05)
def curve(pts,r,m,cyc=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*p,1)
    s.use_endpoint_u=not cyc; s.use_cyclic_u=cyc; s.order_u=4; s.resolution_u=16; o=bpy.data.objects.new('c',c); C.objects.link(o); c.materials.append(m); return o
def ball(p,r,m=chrome):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=r,location=p); o=bpy.context.object; o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    return o
def area(loc,to,size,e,col=(1,1,1)):
    L=bpy.data.lights.new('a','AREA'); L.size=size; L.energy=e; L.color=col; o=bpy.data.objects.new('a',L); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

wall=mat('w',Base_Color=srgb('#F1EBDD'),Roughness=.8); sage=mat('s',Base_Color=srgb(sys.argv[6]),Roughness=.75); deep=mat('d',Base_Color=srgb(sys.argv[7]),Roughness=.5); wood=mat('o',Base_Color=srgb('#B98A5E'),Roughness=.45); leaf=mat('l',Base_Color=srgb('#2F5B41'),Roughness=.45); lime=mat('li',Base_Color=srgb('#D8F36B'),Roughness=.5)
lamp=mat('la',Base_Color=srgb('#FFF6E2'),Emission_Color=srgb('#FFF0CF'),Emission_Strength=2.2); stone=mat('st',Base_Color=srgb('#DCD6C8'),Roughness=.25)
def box(c,d,m,b=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c); o=bpy.context.object; o.scale=d; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if b: q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=5
    for f in o.data.polygons: f.use_smooth=True
    return o
def cyl(c,r,h,m,rot=(0,0,0),b=.03,v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=c,rotation=rot,vertices=v); o=bpy.context.object; o.data.materials.append(m)
    if b: q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=4; q.limit_method='ANGLE'
    for f in o.data.polygons: f.use_smooth=True
    o.data.set_sharp_from_angle(angle=.6); return o
box((0,0,-.05),(14,12,.1),stone,0); WL=box((0,3.2,2),(14,.6,4.2),wall,0)
cut1=box((-1.55,3.1,1.0),(1.9,1.6,2.2),wall,0); cut2=cyl((-1.55,3.1,2.1),.95,1.6,wall,(math.pi/2,0,0),0); 
for c in (cut1,cut2):
    q=WL.modifiers.new('x','BOOLEAN'); q.object=c; q.operation='DIFFERENCE'; c.hide_render=True
box((-1.55,3.56,1.6),(3,.1,3.8),sage,0)
# bench in the arch, desk to the right
box((-1.55,3.1,.42),(1.8,.55,.12),wood); box((-2.2,3.1,.2),(.1,.45,.4),wood); box((-.9,3.1,.2),(.1,.45,.4),wood); box((-1.95,3.1,.56),(.75,.5,.16),deep,.07)
D=cyl((1.7,1.2,.55),1.25,1.1,sage,b=.05); 
for i in range(44):
    a=math.pi+i/43*math.pi; cyl((1.7+1.26*math.cos(a),1.2+1.26*math.sin(a),.52),.045,.98,sage,b=0,v=16)
cyl((1.7,1.2,1.13),1.36,.08,wood,b=.03)
# plus sign on the wall
box((1.7,2.87,2.35),(.72,.06,.24),deep,.02); box((1.7,2.868,2.6),(.24,.06,.26),deep,.02); box((1.7,2.868,2.1),(.24,.06,.26),deep,.02)
for x,z,r in ((1.1,2.55,.2),(1.7,2.05,0),(2.35,2.75,.27)):
    if r: ball((x,1.1,z),r,lamp); cyl((x,1.1,z+1.5),.008,3,deep,b=0,v=12)
# plant
cyl((3.35,2.2,.3),.3,.6,wall); rng=np.random.default_rng(4)
for i in range(16):
    a=i*2.4; l=.75+.5*rng.random(); e=.45+.5*rng.random(); b=Vector((3.35,2.2,.6)); t=b+Vector((math.cos(a)*l*e,math.sin(a)*l*e*.8,l))
    curve([b,(b+t)/2+Vector((0,0,.2)),t],.012,leaf); bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=t); o=bpy.context.object; o.scale=(.13,.025,.27); o.rotation_euler=(.4*math.sin(a),e*math.cos(a)*1.5,a); o.data.materials.append(leaf)
# small things on the desk
cyl((2.15,.75,1.25),.07,.18,lime); box((1.15,.7,1.2),(.32,.22,.05),wall,.01)
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=srgb('#F5EFE2'); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.45
L=bpy.data.lights.new('sun','SUN'); L.energy=3.2; L.angle=.03; L.color=(1,.9,.74); o=bpy.data.objects.new('sun',L); C.objects.link(o); o.rotation_euler=(math.radians(50),0,math.radians(-42))
area((-4,-4,4),(0,2,1),4,160)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); co.location=(.35,-6.2,1.55); co.rotation_euler=(Vector((.35,2,1.42))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=46; sc.camera=co
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=S; cy.use_denoising=True; cy.max_bounces=10; cy.transmission_bounces=8; cy.sample_clamp_indirect=6
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.35
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out
bpy.ops.render.render(write_still=True)
