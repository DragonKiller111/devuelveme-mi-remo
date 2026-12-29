/* Conexión entre jugadores para la versión de GitHub Pages.
   Los navegadores se hablan directamente (WebRTC) y se encuentran por medio de Trystero; no hay servidor propio.
   Solo se conecta cuando alguien escribe una clave en "Mar privado": así nadie queda enlazado con desconocidos. */
(() => {
  if (window.claude && window.claude.use) return; // dentro de Claude ya hay conexión
  const APP = 'dragonkiller111-devuelveme-mi-remo';
  const AJUSTES = window.REMO_RED || {}; // solo para pruebas

  const crear = clave => {
    let mio = {}, cerrada = false, sala = null, accion = null;
    const otros = new Map(), oyentes = new Set();
    const avisar = () => oyentes.forEach(f => f());
    const enviar = destino => accion ? accion.send(mio, destino ? { target: destino } : undefined).catch(() => {}) : Promise.resolve();

    if (clave) {
      sala = Trystero.joinRoom({ appId: APP, password: clave, identity: 'none', ...AJUSTES }, clave);
      accion = sala.makeAction('estado');
      accion.onMessage((datos, { peerId }) => {
        if (cerrada || !datos || typeof datos !== 'object' || Array.isArray(datos)) return;
        otros.set(peerId, datos);
        avisar();
      });
      sala.onPeerJoin(({ peerId }) => { if (!cerrada) enviar(peerId); });
      sala.onPeerLeave(({ peerId }) => { otros.delete(peerId); avisar(); });
      sala.onError(e => console.warn('Multijugador:', e.code));
    }
    const yo = clave ? 'yo-' + Math.random().toString(36).slice(2) : 'yo';
    let miId = yo;
    if (sala) sala.getSelf().then(s => { miId = s.peerId; avisar(); }).catch(() => {});

    return {
      peers: () => [
        { peer: miId, sameTab: true, isMe: true, kind: 'viewer', presence: mio },
        ...[...otros].map(([peer, presence]) => ({ peer, sameTab: false, isMe: false, kind: 'viewer', presence })),
      ],
      async presence(cambios) { mio = { ...mio, ...cambios }; await enviar(); },
      onPeers(f) { oyentes.add(f); return () => oyentes.delete(f); },
      join: async nombre => crear(nombre),
      async leave() { cerrada = true; oyentes.clear(); otros.clear(); if (sala) await sala.leave(); },
    };
  };

  window.claude = { use: async nombre => nombre === 'room' && window.Trystero && window.RTCPeerConnection ? crear('') : null };
})();
