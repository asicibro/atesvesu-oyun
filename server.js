const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const rooms = {};

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

io.on('connection', (socket) => {
  socket.on('createRoom', () => {
    const code = generateRoomCode();
    rooms[code] = { players: [socket.id] };
    socket.join(code);
    socket.emit('roomCreated', { code, playerNumber: 1 });
  });

  socket.on('joinRoom', (code) => {
    const room = rooms[code];
    if (!room) {
      socket.emit('errorMsg', 'Oda bulunamadı');
      return;
    }
    if (room.players.length >= 2) {
      socket.emit('errorMsg', 'Oda dolu');
      return;
    }
    room.players.push(socket.id);
    socket.join(code);
    socket.emit('roomJoined', { code, playerNumber: 2 });
    io.to(code).emit('gameStart');
  });

  socket.on('playerMove', (data) => {
    socket.to(data.code).emit('opponentMove', data);
  });

  socket.on('disconnect', () => {
    for (const code in rooms) {
      rooms[code].players = rooms[code].players.filter(id => id !== socket.id);
      if (rooms[code].players.length === 0) delete rooms[code];
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sunucu çalışıyor: ' + PORT));
