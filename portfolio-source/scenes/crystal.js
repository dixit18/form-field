import * as T from 'three'
// Trace inside a convex brilliant cut using the planes of its crown, girdle and pavilion.
export function crystal(compact=false){
 return new T.ShaderMaterial({
 uniforms:{body:{value:new T.Color(0x16cb91)}},
 vertexShader:`
 varying vec3 local,ray,facet;
 varying mat3 turn;
 void main(){
  local=position/.51;
  mat3 rot=mat3(modelMatrix);
  turn=mat3(normalize(rot[0]),normalize(rot[1]),normalize(rot[2]));
  vec4 wp=modelMatrix*vec4(position,1.);
  ray=(wp.xyz-cameraPosition)*turn;facet=normal;
  gl_Position=projectionMatrix*viewMatrix*wp;
 }`,
 fragmentShader:`
 varying vec3 local,ray,facet;
 varying mat3 turn;
 uniform vec3 body;
 vec3 room(vec3 r){
   vec3 ambient=vec3(.016,.027,.043)+vec3(.20,.29,.38)*pow(abs(r.y),5.);
   float a=atan(r.x,r.z);
   float soft=smoothstep(.79,.97,sin(a*5.+r.y*2.))*smoothstep(.05,.28,r.y+.34);
   float panels=smoothstep(.89,.92,cos(8.*a))*(1.-smoothstep(.21,.76,abs(r.y)));
   float shine=pow(max(dot(r,normalize(vec3(-.5,.6,.9))),0.),150.);
   return ambient+vec3(1.,.95,.84)*(soft*2.3+shine*12.)+vec3(.8,.92,1.)*(panels*2.2+smoothstep(.88,.96,r.y)*2.);
 }
 void plane(vec3 p,vec3 d,vec3 n,float h,inout float nearT,inout vec3 hit){
  float dotN=dot(n,d);
  if(dotN<.00001)return;
  float travel=(h-dot(n,p))/dotN;
  if(travel>.0001&&travel<nearT){nearT=travel;hit=normalize(n);}
 }
 void main(){
  vec3 v=normalize(ray),n=normalize(facet);
  if(dot(n,v)>0.)n=-n;
  vec3 d=refract(v,n,.572),p=local*.961;
  vec3 tint=body;
  vec3 energy=vec3(1.),light=vec3(0.);
  float fresnel=.028+.75*pow(1.-abs(dot(n,v)),5.);
  vec3 sheen=room(turn*reflect(v,n))*fresnel;
  for(int bounce=0;bounce<${compact?3:5};bounce++){
   float t=1000.;vec3 hit=vec3(0.);
   plane(p,d,vec3(0.,1.,0.),.44,t,hit);
   for(int j=0;j<12;j++){
    float a=(float(j)+.5)*.523598776;
    vec3 axis=vec3(cos(a),0.,sin(a));
    vec3 offset=vec3(cos(a+.26179939),0.,sin(a+.26179939));
    plane(p,d,axis,.97,t,hit);
    plane(p,d,offset+vec3(0.,1.02,0.),1.063,t,hit);
    plane(p,d,axis-vec3(0.,1.29,0.),1.028,t,hit);
    plane(p,d,offset-vec3(0.,1.52,0.),1.126,t,hit);
   }
   if(t>9.)break;
   p+=t*d;
   energy*=exp(-vec3(1.68,1.68,1.68)*(.95-tint)*t);
   vec3 exitRay=refract(d,-hit,1.747);
   if(length(exitRay)>.2){
    vec3 source=room(turn*exitRay);
    light+=energy*(source+.058)*.91;
    energy*=.135;
   }
   d=reflect(d,hit);p+=d*.0004;
  }
  vec3 col=sheen+light*1.32+energy*tint*.34+tint*.031;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
}
