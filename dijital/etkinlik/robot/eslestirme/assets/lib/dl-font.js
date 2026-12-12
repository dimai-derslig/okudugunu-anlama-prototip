/* Derslig font inheritance 2.0.1 — HTML Block 1.0.75 supplies the host family. */
(function(global){
  'use strict';
  function hazirla(options){
    var o=options||{},block=o.block,root=o.root||(block&&block.root)||document;
    var app=o.app||root.querySelector('[data-dl-app],.tz-wrap,#sahne,.ex-root,.app-root,.mkw-wrap,.dd-wrap,.dl-stage');
    if(app){app.style.setProperty('font-family','inherit','important');app.style.setProperty('font-weight','400','important');app.setAttribute('data-dl-font','inherited');}
    return Promise.resolve(true);
  }
  global.DersligFont={hazirla:hazirla};
  var script=document.currentScript;
  var block=typeof global.DersligHtmlBlockFor==='function'?global.DersligHtmlBlockFor(script):null;
  var root=(block&&block.root)||(script&&script.getRootNode&&script.getRootNode())||document;
  root.__dlOrtakFontReady=hazirla({block:block,root:root});
})(window);
