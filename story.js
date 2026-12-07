'use strict';
/* Textos y objetos del cuarto. Aquí se edita la historia sin tocar el motor. */
const STORY=(()=>{
/* ---------- textos ---------- */
const ROOMWH=['¿lo oíste?','hay alguien ahí','shhh…','¿quién dijo eso?','te están mirando'];
const BAD=['todo es tu culpa','nadie lo va a notar','¿para qué intentar?','están hablando de ti','¿lo oyes?','siempre te quedas sola'];
const WORDS=[
  {n:'AUSENCIA',c:'Alguien falta. Y duele.'},
  {n:'TRISTEZA',c:'Estoy triste. Puedo estarlo.'},
  {n:'CULPA',c:'No fue mi culpa.'},
  {n:'EXTRAÑAR',c:'Extrañar también es querer.'}
];
const THINGS=[
  {id:'window',zones:[{x:52,y:30,w:44,h:18}],lines:['Afuera llueve. Las gotas bajan por el vidrio sin prisa.','Caminar a casa cuando empieza a llover: de las pocas cosas que siempre te hicieron bien.','Cada casa nueva tuvo una ventana distinta. Ninguna llegó a sentirse tuya.']},
  {id:'bed',zones:[{x:40,y:34,w:16,h:44},{x:10,y:76,w:42,h:12}],lines:['La cama sigue sin hacer.','Hace años que no cierras los ojos del todo.',{t:'Siempre sientes que algo está parado a tu espalda.',k:'far'}]},
  {id:'photo',zones:[{x:104,y:50,w:24,h:12}],lines:['Una foto vieja. Un hombre al que llamaste papá.','No era tu papá. Nadie te lo dijo a tiempo: un día solo se fue, y se llevó hasta tu cama.','Después vinieron otros nombres. Tampoco se quedaron.']},
  {id:'notebook',zones:[{x:128,y:50,w:24,h:12}],lines:['Tu cuaderno. Cuentas, letras, tareas. Estudiar fue lo único que nunca te falló.','Tu abuela te corregía cada error. Ahora te corriges tú sola, y más duro.','En una esquina hay dibujos de niveles y monstruos. Quizá algún día los hagas de verdad.','La última página dice «Estoy bien». Lo escribiste cuatro veces.']},
  {id:'painting',zones:[{x:92,y:34,w:12,h:14}],lines:['Un cuadro viejo. Sus ojos cambian de lugar cuando no lo miras.',{t:'«Lucya… Lucya…»',k:'voice'},'Sabes que los cuadros no hablan. Aun así, esperas a que se calle.']},
  {id:'phone',zones:[{x:86,y:104,w:20,h:16}],lines:['Tu teléfono. Un regalo de despedida.','Fue la primera vez que un lugar solo tuyo cabía en la mano.','Pruebas un juego, terminas otro. Ninguno es tu favorito, y no importa.']},
  {id:'piano',zones:[{x:22,y:90,w:16,h:28}],lines:['Tu teclado. Aprendiste piano casi sola.','Tocas unas notas sin pensar en nada.']},
  {id:'door',zones:[{x:112,y:114,w:32,h:14}],lines:[]}
];

return {ROOMWH,BAD,WORDS,THINGS};
})();
