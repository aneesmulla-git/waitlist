# Draws the opening pictures with Blender (pip install bpy scikit-image). Kind is "tooth" or "plus":
#   python object.py plus out.png 1760 990 48 "#B4D3F6" "#9CC3EE" "#A0C8F5"     (size, quality, wall, stand, glass tint)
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
wall=mat('wall',Base_Color=srgb(sys.argv[6]),Roughness=.8); soft=mat('soft',Base_Color=srgb(sys.argv[7]),Roughness=.45); white=mat('white',Base_Color=srgb('#FBFAF8'),Roughness=.3,Coat_Weight=.4); warm=mat('warm',Base_Color=srgb('#FF9A72'),Roughness=.32,Coat_Weight=.4)
v=[];prof=[(-14,-2.0)]+[(3.4+3*math.sin(a),1-3*math.cos(a)) for a in np.linspace(0,math.pi/2,24)]+[(6.4,16)]
for x in (-18,18): v+=[(x,y,z) for y,z in prof]
n=len(prof); m=bpy.data.meshes.new('w'); m.from_pydata(v,[],[(i,i+1,n+i+1,n+i) for i in range(n-1)]); o=bpy.data.objects.new('w',m); C.objects.link(o); m.materials.append(wall)
for p in m.polygons: p.use_smooth=True
CX=1.75
def cyl(c,r,h,m,rot=(0,0,0),b=.06):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=c,rotation=rot,vertices=160); o=bpy.context.object; o.data.materials.append(m)
    q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=6; q.limit_method='ANGLE'
    for f in o.data.polygons: f.use_smooth=True
    o.data.set_sharp_from_angle(angle=.6); return o
cyl((CX,0,-1.86),1.75,.28,soft); cyl((CX,0,-1.62),1.28,.22,white)
cyl((CX+.5,3.6,.55),2.15,.3,soft,(math.pi/2,0,0),.1)
def capsule(c,l,r,rot,a,b):
    from mathutils import Euler
    e=Euler(rot).to_matrix()
    for sgn,mm in ((1,a),(-1,b)):
        k=curve([Vector(c)+e@Vector((0,0,sgn*t)) for t in (0,l*.33,l*.66,l)],r,mm); k.data.splines[0].type='POLY'; ball(Vector(c)+e@Vector((0,0,sgn*l)),r,mm)
if kind=='tooth':
    o=mesh(tooth,'t',(-1.7,-1.6,-2.1),(1.7,1.6,2.1)); o.data.materials.append(pearl(-.7,.5,sys.argv[8])); o.rotation_euler=(math.radians(9),math.radians(-6),math.radians(-22)); o.location=(CX,0,.42); o.scale=(.84,)*3
    for c,r,mm in (((CX-1.75,-.3,1.25),.2,white),((CX+1.72,-.2,.1),.27,warm),((CX+1.45,.4,1.6),.13,white),((CX-1.45,-.5,-.15),.12,warm),((CX-2.05,.3,.45),.09,soft)): ball(c,r,mm)
else:
    o=mesh(plus,'h',(-1.6,-.8,-1.6),(1.6,.8,1.6)); o.data.materials.append(pearl(-1.0,.35,sys.argv[8])); o.rotation_euler=(math.radians(5),math.radians(-9),math.radians(-28)); o.location=(CX,0,.36); o.scale=(1.05,)*3
    capsule((CX-1.72,-.3,1.05),.2,.15,(.3,.75,0),white,warm); capsule((CX+1.72,-.4,-.35),.23,.17,(.2,-.6,.2),warm,white)
    for c,r,mm in (((CX+1.6,.3,1.45),.15,white),((CX-1.6,-.3,-.55),.11,soft)): ball(c,r,mm)
dk=mat('dk',Base_Color=srgb('#40506E'),Roughness=.9)
for loc,sz in (((-7,-7,.5),2.2),((8.5,-6,3),1.8)):
    bpy.ops.mesh.primitive_plane_add(size=sz*2,location=loc); q=bpy.context.object; q.rotation_euler=(Vector((CX,0,0))-Vector(loc)).to_track_quat('Z','Y').to_euler(); q.data.materials.append(dk); q.visible_camera=False; q.visible_shadow=False
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=srgb('#EEF2F8'); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.3
area((-5,-5,6),(CX,0,0),2.6,1150,(1,.96,.9)); area((6,-3,2),(CX,0,0),3,150,(.9,.95,1)); area((CX+1,3.6,2.4),(CX,0,-.3),2.4,190,(1,.97,.88)); area((0,-9,1),(CX,0,0),5,90)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); co.location=(0,-11,.75); co.rotation_euler=(Vector((0,0,.12))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=50; sc.camera=co
cam.dof.use_dof=True; cam.dof.focus_distance=10.4; cam.dof.aperture_fstop=2
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=S; cy.use_denoising=True; cy.max_bounces=10; cy.transmission_bounces=8; cy.sample_clamp_indirect=6
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.72
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out
bpy.ops.render.render(write_still=True)
