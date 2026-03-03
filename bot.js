var room = HBInit({
  roomName: "🌎 EHA | 3v3 | Futsal 🌎",
  maxPlayers: 16,
  public: true,
  geo: { code: "br", lat: -30.0346, lon: -51.2177 }
});

room.setDefaultStadium("Big");
room.setScoreLimit(2);
room.setTimeLimit(2);
room.setTeamsLock(true);

const ADMIN_CODE = "15412";
const DISCORD_LINK = "https://discord.gg/vdjDcUfPNZ";

let contas = {};
let fila = [];
let ultimoTouch = null;
let penultimoTouch = null;

/* =========================
   FUNÇÃO DE ANÚNCIO
========================= */
function enviar(msg, id=null, cor=0x00FF00){
  room.sendAnnouncement(msg, id, cor, "bold", 2);
}

/* =========================
   ATUALIZAR RANK
========================= */
function atualizarRank(nome){
  let c = contas[nome];
  if(!c) return;

  if(c.gols >= 500 && c.assists >= 200) c.tier = "🌐 Mundial++";
  else if(c.gols >= 300 && c.assists >= 100) c.tier = "🌎 Mundial+";
  else if(c.gols >= 200 && c.assists >= 75) c.tier = "🔴 Lendario";
  else if(c.gols >= 100 && c.assists >= 50) c.tier = "🟡 Pro";
  else if(c.gols >= 50) c.tier = "⚪ Intermediario";
  else c.tier = "🟤 Noob";
}

/* =========================
   BALANCEAMENTO + DISTRIBUIÇÃO
========================= */
function balancearTimes(){
  let players = room.getPlayerList().filter(p=>p.team!=0 && !p.bot);
  let reds = players.filter(p=>p.team==1);
  let blues = players.filter(p=>p.team==2);

  while(Math.abs(reds.length - blues.length) > 1){
    if(reds.length > blues.length){
      room.setPlayerTeam(reds[reds.length-1].id,2);
    } else {
      room.setPlayerTeam(blues[blues.length-1].id,1);
    }
    reds = room.getPlayerList().filter(p=>p.team==1 && !p.bot);
    blues = room.getPlayerList().filter(p=>p.team==2 && !p.bot);
  }
}

/* =========================
   INICIAR PARTIDA (AUTO)
========================= */
function iniciarSePossivel(){
  let players = room.getPlayerList().filter(p=>p.team!=0 && !p.bot);
  let score = room.getScores();

  if(players.length > 0 && !score){
    balancearTimes();
    setTimeout(()=>{ room.startGame(); }, 1000);
  }
}

/* =========================
   FILA
========================= */
function atualizarFila(){
  while(fila.length > 0){
    let players = room.getPlayerList().filter(p=>p.team!=0 && !p.bot);
    if(players.length >= 6) break;

    let next = fila.shift();
    if(!room.getPlayer(next.id)) continue;

    let reds = room.getPlayerList().filter(p=>p.team==1 && !p.bot).length;
    let blues = room.getPlayerList().filter(p=>p.team==2 && !p.bot).length;

    room.setPlayerTeam(next.id, reds <= blues ? 1 : 2);
  }

  iniciarSePossivel();
}

/* =========================
   PLAYER JOIN
========================= */
room.onPlayerJoin = function(player){
  enviar("━━━━━━━━━━━━━━━━━━━━", player.id, 0x00FFFF);
  enviar("🌎 Bem-vindo ao EHA 3v3 Winner Stays!", player.id, 0xFFFFFF);
  enviar("Digite !registrar senha", player.id, 0xFFFF00);
  enviar("Digite !login senha", player.id, 0xFFFF00);
  enviar("Digite !help para ver comandos", player.id, 0xFFFF00);
  enviar("━━━━━━━━━━━━━━━━━━━━", player.id, 0x00FFFF);

  if(player.bot){
    room.setPlayerTeam(player.id,0); // bot sempre no spec
    return;
  }

  // Distribuição automática usando balanceamento
  balancearTimes();

  // Se não tiver jogador em time, coloca no menor time
  let reds = room.getPlayerList().filter(p=>p.team==1 && !p.bot).length;
  let blues = room.getPlayerList().filter(p=>p.team==2 && !p.bot).length;
  if(player.team==0){
    if(reds <= blues) room.setPlayerTeam(player.id,1);
    else room.setPlayerTeam(player.id,2);
  }

  iniciarSePossivel();
};

room.onPlayerLeave = function(player){
  fila = fila.filter(p=>p.id != player.id);
  setTimeout(atualizarFila,200);
};

/* =========================
   AUTO RESTART
========================= */
room.onGameStop = function(){
  room.setTeamsLock(true);
  setTimeout(iniciarSePossivel, 1000); // reinicia automaticamente
};

/* =========================
   DETECTAR TOQUES
========================= */
room.onPlayerBallKick = function(player){
  penultimoTouch = ultimoTouch;
  ultimoTouch = player;
};

/* =========================
   GOL + WINNER STAYS
========================= */
room.onTeamGoal = function(team){
  let score = room.getScores();
  if(!score) return;

  let players = room.getPlayerList().filter(p=>p.team!=0 && !p.bot);

  // Contar gols e assists
  if(players.length > 0){
    if(ultimoTouch && contas[ultimoTouch.name]) {
      contas[ultimoTouch.name].gols++;
      atualizarRank(ultimoTouch.name);
    }
    if(penultimoTouch && contas[penultimoTouch.name] && penultimoTouch != ultimoTouch){
      contas[penultimoTouch.name].assists++;
      atualizarRank(penultimoTouch.name);
    }
  }

  // Winner Stays
  if(score.red == 3 || score.blue == 3){
    let timeVencedor = score.red == 3 ? 1 : 2;
    let timePerdedor = score.red == 3 ? 2 : 1;
    let playersAll = room.getPlayerList();

    playersAll.forEach(p=>{
      if(contas[p.name]){
        if(p.team == timeVencedor){
          contas[p.name].vitorias = (contas[p.name].vitorias||0)+1;
          contas[p.name].jogos = (contas[p.name].jogos||0)+1;
        }
        if(p.team == timePerdedor){
          contas[p.name].derrotas = (contas[p.name].derrotas||0)+1;
          contas[p.name].jogos = (contas[p.name].jogos||0)+1;
        }
      }
    });

    playersAll.forEach(p=>{
      if(p.team == timePerdedor){
        room.setPlayerTeam(p.id,0);
        fila.push(p);
      }
    });

    atualizarFila();
    setTimeout(()=>{ room.stopGame(); }, 1000);
  }
};

/* =========================
   CHAT + COMANDOS
========================= */
room.onPlayerChat = function(player,msg){
  if(msg.startsWith("!")){
    let args = msg.split(" ");
    let cmd = args[0].toLowerCase();

    if(cmd === "!registrar"){
      if(contas[player.name]){
        enviar("Já existe conta com esse nick.", player.id, 0xFF0000);
        return false;
      }
      contas[player.name] = {senha: args[1]||"123", jogos:0, vitorias:0, derrotas:0, gols:0, assists:0, tier:"🟤 Noob", admin:false, mod:false};
      enviar("Registrado com sucesso!", player.id);
      return false;
    }

    if(cmd === "!login"){
      let conta = contas[player.name];
      if(!conta){ enviar("Conta não encontrada.", player.id, 0xFF0000); return false; }
      if(conta.senha!==args[1]){ enviar("Senha incorreta.", player.id, 0xFF0000); return false; }
      enviar("Login realizado!", player.id);
      return false;
    }

    if(cmd === "!moderadoreha"){
      let conta = contas[player.name];
      if(!conta){ enviar("Você precisa registrar primeiro.", player.id, 0xFF0000); return false; }
      conta.mod = true;
      room.setPlayerAdmin(player.id,true); // Admin do jogo
      enviar("Você agora é Moderador e Admin!", player.id, 0x00FF00);
      return false;
    }

    if(cmd === "!bb"){
      room.kickPlayer(player.id,"Entre no nosso discord! "+DISCORD_LINK,false);
      return false;
    }

    if(cmd === "!help"){
      enviar("Comandos disponíveis:", player.id);
      enviar("!registrar senha", player.id);
      enviar("!login senha", player.id);
      enviar("!stats [nome]", player.id);
      enviar("!bb", player.id);
      return false;
    }

    if(cmd === "!stats"){
      let nome = args.length>1? args.slice(1).join(" "): player.name;
      let conta = contas[nome];
      if(!conta){ enviar("Jogador não encontrado ou não registrado.", player.id, 0xFF0000); return false; }
      enviar(`📊 Stats de ${nome}`, player.id, 0x00FFFF);
      enviar(`Jogos: ${conta.jogos}   Vitórias: ${conta.vitorias}   Derrotas: ${conta.derrotas}`, player.id);
      enviar(`Gols: ${conta.gols}   Assistências: ${conta.assists}`, player.id);
      return false;
    }

    enviar(`Comando "${cmd}" não encontrado.`, player.id, 0xFF0000);
    return false;
  }

  let data = contas[player.name];
  if(!data) return true;

  let cor = data.mod ? 0x00FF00 : 0xFFFFFF;
  let tag = data.mod ? "[Moderador]" : "";
  
  room.sendAnnouncement(
    `${tag}[${data.tier}] ${player.name}: ${msg}`,
    null,
    cor,
    "bold",
    0
  );

  return false;
};
