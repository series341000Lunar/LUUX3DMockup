/**
 * Physically based base palette. All screen art is generated in tools/surfaces.py
 * and kept as independent sRGB textures. Glass has an opaque, shaded backing
 * layer so that a single facade can have different shades on adjacent panes.
 */
export const styles={};
export function mat(key,c,rough=.65,metal=0,opt={}){
 styles[key]={c,rough,metal,...opt};
 return key
}
export function finish(key,c,map,scale,rough=.83,metal=0,opt={}){
 return mat(key,c,rough,metal,{map,scale,...opt})
}
export const glazing=(k,c,r=.185,m=.48,options={})=>mat(k,c,r,m,{glass:true,...options});
export const ink=(k,t,brightness=1)=>mat(k,'#ffffff',.75,0,{map:t,screen:true,brightness,unlit:true});
mat('void','#191e21',.86);
mat('gasket','#252b2d',.63);
mat('coal','#414748',.47,.3);
mat('zinc','#879393',.46,.52);
mat('steel','#949fa5',.34,.57);
mat('alu','#d0d8d8',.34,.54);
mat('enamel','#edf0e9',.36,.24);
mat('pearl','#e5e4db',.36,.38);
mat('mirror','#d8e5eb',.19,.8);
mat('steelDark','#46545e',.31,.55);
mat('gold','#bc8a48',.36,.56);
mat('brass','#88643d',.36,.6);
mat('bronze','#584b40',.42,.5);
mat('ash','#233039',.34,.42);
mat('marine','#213a55',.32,.4);
mat('warmwhite','#fff6df',.62,.02,{emissive:'#e5d4b5',light:.11});
mat('lamp','#fff9d7',.5,0,{emissive:'#ffdf97',light:.48});
mat('letter','#fafbf7',.28,.21,{emissive:'#fff9f1',light:.18});
mat('shade','#333842',.93,.04);
mat('office','#b6b6ad',.82,.04);
mat('interior','#766e5f',.88);
mat('dusk','#363c3c',.7);
mat('stone','#d5d0c4',.88);
mat('warmStone','#cdc2ac',.88);
mat('mortar','#a6977d',.87);
mat('brick','#dbc19b',.81);
mat('brickLight','#ecd3b0',.82);
mat('limestone','#dfd5bf',.81);
mat('granite','#a19e96',.93);
mat('darkStone','#676762',.92);
mat('gRock','#888681',.94);
mat('concrete','#bdbdb6',.94);
mat('sill','#9c876b',.69);
mat('wood','#926443',.8);
mat('walnut','#633f2b',.71);
mat('oak','#bb9965',.72);
mat('fabric','#b3afa4',.84);
mat('atriumMetal','#85959a',.44,.52);
mat('spandrel','#a9bdbb',.34,.33);
mat('spandrelLite','#c7d5d3',.32,.27);
mat('bluePanel','#54707b',.39,.44);
mat('glassFrame','#99a7a7',.35,.51);
mat('airVent','#666f72',.5,.58);
glazing('sea','#476977',.165,.55);
glazing('storm','#374e60',.155,.51);
glazing('cloud','#79959d',.195,.44);
glazing('deepsky','#314459',.15,.44);
glazing('foggy','#9caeab',.32,.28);
glazing('bay','#3f4d50',.165,.47);
glazing('greyGlass','#526465',.195,.51);
glazing('hall','#425961',.13,.48);
glazing('teal','#47636b',.195,.45);
glazing('greenGlass','#7d9d99',.26,.31);
glazing('glassClear','#53828b',.115,.31,{alpha:.49,double:true});
glazing('balustrade','#85b6ba',.17,.26,{alpha:.61,double:true});
glazing('tinted','#548091',.14,.34,{alpha:.72,double:true});
finish('stoneFace','#ffffff','travertine',3.6);
finish('ilminTiles','#ffffff','tiles',2.16);
finish('roof','#ffffff','roof',5.6);
finish('pavement','#ffffff','paving',5.6);
finish('plaza','#ffffff','plaza',7.2);
finish('pitch','#ffffff','asphalt',6);
finish('grit','#ffffff','concrete',3);
finish('roughBlock','#ffffff','roughstone',3.5);
finish('shore','#ffffff','shore',2.25);
finish('grass','#ffffff','lawn',3.4);
ink('LUUX','luux',1.03);ink('ILMIN_LED','ilmin',1.02);
mat('ILMIN_poster','#ffffff',.91,0,{map:'banner',double:true});
mat('print','#ffffff',.87,0,{map:'frontglass'});
mat('dotPanel','#29292e',.52,.22);
mat('tvFrame','#151a1d',.33,.52);
mat('rail','#414b48',.48,.45);
mat('blackIron','#31393a',.41,.43);
mat('cobalt','#0c4c8c',.51,.08);
mat('skyBlue','#50aece',.48,.19);
mat('safety','#ea9225',.64,.06);
mat('red','#cc3d31',.57,.13);
mat('springRed','#e43538',.33,.16);
mat('springBlue','#205eb4',.33,.14);
mat('springInner','#e9ba34',.45,.08);
mat('clay','#bf7056',.71);
mat('marble','#dbd9ce',.63);
mat('trafficWhite','#efebe0',.8);
mat('trafficYellow','#e5ac43',.79);
mat('trafficBlue','#5197c7',.83);
mat('trafficPink','#d38c9f',.84);
mat('greenSign','#196850',.49,.06);
mat('greenLight','#31bf8c',.33,0,{emissive:'#25f795',light:.62});
mat('redLight','#e14032',.33,0,{emissive:'#ff4734',light:.67});
mat('violet','#764ca5',.53);
mat('bark','#615346',.9);
mat('field','#5f7439',.95);
mat('leaf','#ffffff',.91,0,{double:true,leaf:true});
mat('hedge','#64713b',.87,0,{double:true});
mat('water','#4b9692',.2,.26,{water:true,double:true});
mat('rapids','#90c1ba',.28,.18,{alpha:.84,double:true});
mat('foam','#d9efea',.49,.02,{alpha:.89,double:true});
mat('mist','#e8ffff',.68,.1,{alpha:.48,double:true});
mat('paleRock','#c7c0af',.8);
mat('base','#8f928e',.84);
mat('earth','#a6a59d',.86);
mat('inset','#778280',.81);

