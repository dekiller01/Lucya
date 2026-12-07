'use strict';
/* Historia de Lucya. Aquí se edita el texto sin tocar el motor.
   Cada objeto del cuarto tiene "capas": la primera vez que lo miras, algo cotidiano;
   las siguientes veces, algo más profundo. Las capas se revelan poco a poco. */
const STORY=(()=>{
const ROOMWH=['¿lo oíste?','hay alguien ahí','shhh…','¿quién dijo eso?','te están mirando'];
const BAD=['todo es tu culpa','nadie lo va a notar','¿para qué intentar?','están hablando de ti','¿lo oyes?','siempre te quedas sola'];
const WORDS=[
  {n:'AUSENCIA',c:'Alguien falta. Y duele.'},
  {n:'TRISTEZA',c:'Estoy triste. Puedo estarlo.'},
  {n:'CULPA',c:'No fue mi culpa.'},
  {n:'EXTRAÑAR',c:'Extrañar también es querer.'}
];
const THINGS=[
  {id:'window',zones:[{x:52,y:30,w:44,h:18}],layers:[
    ['Afuera llueve. Las gotas bajan por el vidrio sin prisa.'],
    ['Caminar a casa cuando empieza a llover: de las pocas cosas que siempre te hicieron bien.'],
    ['Cada casa nueva tuvo una ventana distinta. Ninguna llegó a sentirse tuya.']
  ]},
  {id:'bed',zones:[{x:40,y:34,w:16,h:44},{x:10,y:76,w:42,h:12}],layers:[
    ['La cama sigue sin hacer. Hoy no hay prisa.'],
    ['Duermes poco. Cierras los ojos a medias, por si acaso.'],
    ['Hace años que no cierras los ojos del todo.',{t:'Siempre sientes que algo está parado a tu espalda.',k:'far'}]
  ]},
  {id:'photo',zones:[{x:104,y:50,w:24,h:12}],layers:[
    ['Una foto vieja. Un hombre sonríe a la cámara con una niña sobre los hombros.'],
    ['Lo llamaste papá durante años.'],
    ['No lo era. Nadie te lo dijo a tiempo: un día se fue, y se llevó hasta tu cama.','Después vinieron otros nombres. Tampoco se quedaron.']
  ]},
  {id:'notebook',zones:[{x:128,y:50,w:24,h:12}],layers:[
    ['Tu cuaderno. Cuentas, letras, tareas. Estudiar fue lo único que nunca te falló.'],
    ['En una esquina hay dibujos de niveles y monstruos. Quizá algún día los hagas de verdad.'],
    ['Tu abuela te corregía cada error. Ahora te corriges tú sola, y más duro.','La última página dice «Estoy bien». Lo escribiste cuatro veces.']
  ]},
  {id:'painting',zones:[{x:92,y:34,w:12,h:14}],layers:[
    ['Un cuadro viejo de un bosque. Dos puntos blancos entre los árboles: ojos, o un reflejo.'],
    ['Los ojos cambian de lugar cuando no lo miras.'],
    [{t:'«Lucya… Lucya…»',k:'voice'},'Sabes que los cuadros no hablan. Aun así, esperas a que se calle.']
  ]},
  {id:'phone',zones:[{x:86,y:104,w:20,h:16}],layers:[
    ['Tu teléfono, con la pantalla apagada. Tres juegos a medias.'],
    ['Fue un regalo de despedida. La primera vez que un lugar solo tuyo cabía en la mano.'],
    ['Pruebas un juego, terminas otro. Ninguno es tu favorito, y no importa.']
  ]},
  {id:'piano',zones:[{x:22,y:90,w:16,h:28}],layers:[
    ['Tu teclado. Aprendiste piano casi sola.'],
    ['Tocas unas notas sin pensar en nada.'],
    ['Es de las pocas veces en que la casa no pesa.']
  ]},
  {id:'door',zones:[{x:112,y:114,w:32,h:14}],layers:[[]]}
];

const INTRO=['Domingo por la tarde. Llueve.','Este es tu cuarto.','Acércate a las cosas y pulsa A para mirarlas.'];
const DOOR_EARLY=['La puerta está cerrada. Del otro lado llega el ruido apagado de la casa.','No tienes prisa por salir.'];
const DOOR_MID=['Hay voces al otro lado. No distingues las palabras.','Todavía no.'];

/* Jefe: una alucinación. Nadie más la ve. */
const BOSS_INTRO=[
  'Algo se descuelga del techo, despacio.',
  'Tiene los ojos del cuadro. Todos.',
  {t:'«Lucya… Lucya…»',k:'voice'},
  'Sabes que no puede estar aquí. Pero lo ves.',
  'Dispárale hasta que se deshaga.'
];
const BOSS_FAR=['—¿Lucya? ¿Con quién hablas?','—Escuché ruidos. ¿Estás bien?'];
const VICTORY=[
  'La figura se deshace como humo.',
  'El suelo está intacto. Nada se rompió. Nadie más la vio.',
  'No desaparece todo. Pero pesa menos.',
  'Afuera dejó de llover.'
];

/* Cinemática del nacimiento */
const CINE={
  caption:'Hace diecinueve años.',
  lines:[
    {t:'—Shh… ya estás aquí.',k:'mom',who:'none'},
    {t:'—Aquí estoy.',k:'mom',who:'none'}
  ],
  title:'LUCYA'
};

return {ROOMWH,BAD,WORDS,THINGS,INTRO,DOOR_EARLY,DOOR_MID,BOSS_INTRO,BOSS_FAR,VICTORY,CINE};
})();
