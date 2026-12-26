# Draws the opening pictures with Blender (pip install bpy scikit-image). Kind is "tooth" or "plus":
#   python object.py tooth out.png 1920 1080 72 "#9DB8A6" "#A9D3BF"     (size, quality, backdrop tint, glass tint)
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
# curved studio backdrop
ivory=mat('wall',Base_Color=srgb('#F1EBDD'),Roughness=.75); sage=mat('sage',Base_Color=srgb(sys.argv[6]),Roughness=.7)
v=[];f=[];prof=[(-14,-2.0)]+[(2.6+3*math.sin(a),1-3*math.cos(a)) for a in np.linspace(0,math.pi/2,24)]+[(5.6,14)]
for i,x in enumerate((-16,16)):
    v+= [(x,y,z) for y,z in prof]
n=len(prof); f=[(i,i+1,n+i+1,n+i) for i in range(n-1)]
m=bpy.data.meshes.new('w'); m.from_pydata(v,[],f); o=bpy.data.objects.new('w',m); C.objects.link(o); m.materials.append(ivory)
for p in m.polygons: p.use_smooth=True
CX=1.55
bpy.ops.mesh.primitive_torus_add(major_radius=6.4,minor_radius=1.5,major_segments=160,minor_segments=60,location=(CX+4.3,4.6,3.9),rotation=(math.pi/2,0,0)); t=bpy.context.object; t.data.materials.append(sage)
for p in t.data.polygons: p.use_smooth=True
if kind=='tooth':
    o=mesh(tooth,'t',(-1.7,-1.6,-2.1),(1.7,1.6,2.1)); o.data.materials.append(pearl(-.9,.35,sys.argv[7])); o.rotation_euler=(math.radians(9),math.radians(5),math.radians(24)); o.location=(CX,0,.25); o.scale=(.95,)*3
else:
    o=mesh(plus,'h',(-1.6,-.8,-1.6),(1.6,.8,1.6)); o.data.materials.append(pearl(-1.05,.3,sys.argv[7])); o.rotation_euler=(math.radians(6),math.radians(12),math.radians(32)); o.location=(CX,0,.3); o.scale=(1.22,)*3
glow=mat('ring',Base_Color=srgb('#F3E7C6'),Metallic=1,Roughness=.12,Emission_Color=srgb('#FFF0C8'),Emission_Strength=.25)
R=2.12
def orb(a,r=R,tilt=.85): return (CX+r*math.cos(a),r*.8*math.sin(a),.2+r*tilt*math.cos(a+.5)*.62)
ring=[orb(a) for a in np.linspace(0,2*math.pi,64,endpoint=False)]
if kind=='tooth':
    curve(ring,.016,glow,True)
    for a,r in ((-.35,.17),(3.5,.13),(2.55,.1)): ball(orb(a),r)
else:
    tube=mat('tube',Base_Color=srgb('#1C4037'),Roughness=.28,Coat_Weight=.5)
    pts=[]
    for a in np.linspace(math.radians(-62),math.radians(208),40): pts.append((CX+2.0*math.cos(a),-1.15*math.sin(a+math.radians(180))*1.0,.25+.85*math.sin(a-.5)*-1*.9))
    curve(ring,.016,glow,True)
    for a,r in ((-.35,.17),(3.5,.13),(2.55,.1)): ball(orb(a),r)
dk=mat('dk',Base_Color=srgb('#1C2B26'),Roughness=.9)
for loc,sz in (((-7,-7,.5),2.2),((8.5,-6,3),1.8)):
    bpy.ops.mesh.primitive_plane_add(size=sz*2,location=loc); q=bpy.context.object; q.rotation_euler=(Vector((CX,0,0))-Vector(loc)).to_track_quat('Z','Y').to_euler(); q.data.materials.append(dk); q.visible_camera=False; q.visible_shadow=False
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=srgb('#EFEBDF'); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.3
area((-5,-5,6),(CX,0,0),2.6,1150,(1,.93,.82)); area((6,-3,2),(CX,0,0),3,150,(.86,1,.94)); area((CX+1,3.6,2.4),(CX,0,-.3),2.4,190,(1,.97,.88)); area((0,-9,1),(CX,0,0),5,90)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); co.location=(0,-11,.75); co.rotation_euler=(Vector((0,0,.12))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=50; sc.camera=co
cam.dof.use_dof=True; cam.dof.focus_distance=10.4; cam.dof.aperture_fstop=1.4
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=S; cy.use_denoising=True; cy.max_bounces=10; cy.transmission_bounces=8; cy.sample_clamp_indirect=6
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.72
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out
bpy.ops.render.render(write_still=True)
