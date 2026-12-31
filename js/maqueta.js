/* En Liérganes se añade la salida en color (op.color), con la misma sombra de contacto más contenida.
   Maqueta gris: un solo material mate, luz neutra y suave, sombra de contacto (oclusión en pantalla) y
   salida en grises medios. Solo actúa en el modo maqueta; al terminar cada fotograma deja la escena como estaba. */
export function crearMaqueta(T, renderer, op = {}) {
    const O = Object.assign({ srgb: false, material: true, exposicion: 1.9, negro: .2, blanco: 1, gamma: 1.5, fondo: .86 }, op);
    const movil = matchMedia('(pointer: coarse)').matches, MUESTRAS = movil ? 8 : 16;
    const camara = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), escena = new T.Scene(), cuadro = new T.Mesh(new T.PlaneGeometry(2, 2));
    cuadro.frustumCulled = false; escena.add(cuadro);
    const tam = new T.Vector2();
    let color = null, ao = null;
    const vert = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const comun = 'uniform sampler2D prof;uniform mat4 proy,inv;varying vec2 v;\n' +
        'vec3 pos(vec2 q){float d=texture2D(prof,q).x;vec4 p=inv*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}\n';
    const pasoAO = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { prof: { value: null }, proy: { value: new T.Matrix4() }, inv: { value: new T.Matrix4() }, px: { value: new T.Vector2() } }, vertexShader: vert,
        fragmentShader: comun + `uniform vec2 px;
float azar(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float radio(vec3 P,vec3 N,float R,float giro){
  vec3 t=normalize(cross(N,abs(N.z)<.9?vec3(0,0,1):vec3(1,0,0))),b=cross(N,t);float o=0.;
  for(int i=0;i<${MUESTRAS};i++){
    float k=(float(i)+.5)/${MUESTRAS}.,a=float(i)*2.39996+giro,r=sqrt(k);
    vec3 d=t*cos(a)*r+b*sin(a)*r+N*sqrt(1.-k);
    vec3 S=P+d*R*mix(.15,1.,fract(k*7.13+giro));
    vec4 c=proy*vec4(S,1.);vec2 q=c.xy/c.w*.5+.5;
    if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;
    float z=pos(q).z,dz=z-S.z;
    if(dz>R*.04+abs(P.z)*.004)o+=smoothstep(0.,1.,R/max(abs(P.z-z),R));
  }
  return o/${MUESTRAS}.;
}
void main(){
  if(texture2D(prof,v).x>=1.){gl_FragColor=vec4(1.);return;}
  vec3 P=pos(v),dx=pos(v+vec2(px.x,0))-P,dx2=P-pos(v-vec2(px.x,0)),dy=pos(v+vec2(0,px.y))-P,dy2=P-pos(v-vec2(0,px.y));
  if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;
  vec3 N=normalize(cross(dx,dy));float giro=azar(gl_FragCoord.xy)*6.2832;
  float cerca=radio(P,N,.28,giro),amplio=radio(P,N,1.3,giro+1.7);
  gl_FragColor=vec4(clamp((1.-cerca*.85)*(1.-amplio*.8),0.,1.));
}` });
    const final = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { prof: { value: null }, proy: { value: new T.Matrix4() }, inv: { value: new T.Matrix4() }, col: { value: null }, ocl: { value: null }, px: { value: new T.Vector2() },
        expo: { value: O.exposicion }, niv: { value: new T.Vector2(O.negro, O.blanco) }, gam: { value: O.gamma }, fondo: { value: O.fondo }, tinta: { value: 0 } }, vertexShader: vert,
        fragmentShader: comun + `uniform sampler2D col,ocl;uniform vec2 px,niv;uniform float expo,gam,fondo,tinta;
void main(){
  float d=texture2D(prof,v).x,a=1.;
  if(d<1.){float z=pos(v).z,s=0.,w=0.;
    for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=v+vec2(float(x)+.5,float(y)+.5)*px;float k=max(0.,1.-abs(pos(q).z-z)*6.)+.001;s+=texture2D(ocl,q).r*k;w+=k;}
    a=s/w;}
  vec3 c=texture2D(col,v).rgb;
  if(tinta>.5){gl_FragColor=vec4(c*(d<1.?mix(.52,1.,a):1.),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;}
  vec4 m=textureLod(col,vec2(.5),20.);float medio=dot(m.rgb,vec3(.2126,.7152,.0722))/max(m.a,.02);float l=dot(c,vec3(.2126,.7152,.0722));
  ${O.srgb ? 'l*=clamp(.8/max(medio,.001),.72,1.45);' : 'l=1.-exp(-l*expo*clamp(.29/max(medio,.001),.5,1.6));l=l<=.0031308?l*12.92:1.055*pow(l,1./2.4)-.055;'}
  l=pow(clamp(l,0.,1.),gam);
  l=mix(l,l*l*(3.-2.*l),.22);   // un punto de contraste en los medios
  l=mix(niv.x,niv.y,l)*mix(.4,1.,a);
  if(d>=1.)l=fondo;
  l+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  gl_FragColor=vec4(vec3(l),1.);
}` });

    let gris = null, vidrio = null;
    const claros = new Map();
    function materialDe(m) {
        if (m && m.alphaTest > 0 && m.map) {   // hojas: misma silueta, gris claro
            let c = claros.get(m.uuid); if (!c) { c = m.clone(); c.color.setRGB(2.7, 2.7, 2.7); c.envMapIntensity = 0; claros.set(m.uuid, c); } return c;
        }
        if (!m || m.visible === false || m.stencilWrite || m.alphaTest > 0 || m.isShaderMaterial || (m.transparent && m.vertexColors)) return m;
        const esVidrio = m.transmission > 0 || (m.transparent && m.opacity < .9);
        const clave = (esVidrio ? 'v' : 'g') + m.side + (m.clippingPlanes?.length ? m.uuid : '') + (m.flatShading ? 'f' : '');
        let c = claros.get(clave);
        if (!c) {
            c = new T.MeshStandardMaterial(esVidrio ? { color: 0xffffff, roughness: .2, metalness: 0, transparent: true, opacity: .16, depthWrite: false } : { color: 0xbdbdbd, roughness: .95, metalness: 0 });
            c.side = m.side; c.flatShading = !!m.flatShading; c.clippingPlanes = m.clippingPlanes; c.clipShadows = m.clipShadows; c.envMapIntensity = 0;
            claros.set(clave, c);
        }
        return c;
    }
    function vestir(scene) {
        const deshacer = [], guardar = (o, k, val) => { const v0 = o[k]; o[k] = val; deshacer.push(() => { o[k] = v0; }); };
        const tono = (c, hex) => { const v0 = c.getHex(); c.setHex(hex); deshacer.push(() => c.setHex(v0)); };
        guardar(scene, 'background', null); guardar(scene, 'fog', null); guardar(scene, 'environment', null);
        scene.traverseVisible(o => {
            if (o.name === 'cielo') guardar(o, 'visible', false);
            else if (o.isHemisphereLight) { tono(o.color, 0xffffff); tono(o.groundColor, 0x8c8c8c); guardar(o, 'intensity', 1.25); }
            else if (o.isAmbientLight) { tono(o.color, 0xffffff); guardar(o, 'intensity', .2); }
            else if (o.isDirectionalLight) { tono(o.color, 0xffffff); guardar(o, 'intensity', o.castShadow ? 2.6 : .5); }
            else if (o.isPointLight || o.isSpotLight || o.isRectAreaLight) guardar(o, 'intensity', 0);
            else if (o.isMesh) guardar(o, 'material', Array.isArray(o.material) ? o.material.map(materialDe) : materialDe(o.material));
        });
        return () => { for (let i = deshacer.length - 1; i >= 0; i--) deshacer[i](); };
    }

    function medida() {
        renderer.getDrawingBufferSize(tam);
        const k = movil ? 1 : Math.min(1.5, Math.sqrt(4.2e6 / Math.max(1, tam.x * tam.y)));
        const w = Math.max(1, Math.round(tam.x * k)), h = Math.max(1, Math.round(tam.y * k));
        if (color && color.width === w && color.height === h) return;
        color?.dispose(); ao?.dispose();
        const z = new T.DepthTexture(w, h); z.format = 1027; z.type = 1020;
        color = new T.WebGLRenderTarget(w, h, { type: 1016, depthTexture: z, stencilBuffer: true, generateMipmaps: true, minFilter: 1008 });   // los mipmaps dan la luz media
        ao = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
    }

    /* dibujar() debe pintar la escena con la cámara dada; scene es opcional (si falta, no se cambian materiales ni luces). */
    return function dibujar(camera, pintar, scene, enColor = false) {
        final.uniforms.tinta.value = enColor ? 1 : 0;
        medida();
        const antes = renderer.getRenderTarget(), auto = renderer.autoClear, planos = renderer.clippingPlanes;
        const volver = O.material && scene && !enColor ? vestir(scene) : null;
        const alfa = renderer.getClearAlpha(); if (!enColor) renderer.setClearAlpha(0);
        renderer.setRenderTarget(color); renderer.clear();
        try { pintar(); } finally { volver?.(); renderer.setClearAlpha(alfa); }
        renderer.autoClear = true; renderer.clippingPlanes = [];
        for (const m of [pasoAO, final]) {
            m.uniforms.prof.value = color.depthTexture; m.uniforms.proy.value.copy(camera.projectionMatrix);
            m.uniforms.inv.value.copy(camera.projectionMatrix).invert(); m.uniforms.px.value.set(1 / color.width, 1 / color.height);
        }
        cuadro.material = pasoAO; renderer.setRenderTarget(ao); renderer.render(escena, camara);
        final.uniforms.col.value = color.texture; final.uniforms.ocl.value = ao.texture;
        cuadro.material = final; renderer.setRenderTarget(antes); renderer.render(escena, camara);
        renderer.autoClear = auto; renderer.clippingPlanes = planos;
    };
}
