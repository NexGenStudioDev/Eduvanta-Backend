import io from './config/Socket/SocketServer.mjs';
import express from 'express';
import app from './routes/app.mjs';
import path from 'path';
import cookieParser from 'cookie-parser';
import rabbitMQService from './service/rabbitmq.service.mjs';
import SocketEvent from './config/Socket/SocketEvent.mjs';
import Socket_Middleware from './config/Socket/SocketMiddleWare.mjs';

app.use(cookieParser());

// System health probe
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services: { rabbitmq: rabbitMQService.getStats().mode },
  });
});

app.get('/', (req, res) => {
 
    res.status(200).json({
      name: 'Eduvanta Backend API Engine',
      tagline: 'Where Knowledge Finds Its Future.',
      status: 'online',
      port: 3000,
      timestamp: new Date().toISOString(),
    });
  
});

app.use(express.static(path.join(path.resolve(), 'public')));
app.use(
  '/api/images',
  express.static(path.join(path.resolve(), 'public', 'images'))
);
app.use(
  '/api/upload',
  express.static(path.join(path.resolve(), 'public', 'upload'))
);

io.on('connection', (socket) => SocketEvent(socket));
io.use((socket, next) => Socket_Middleware(socket, next));

app.use((err, req, res, next) => {

  if (err) {
    console.error(err.stack || err);
    return res
      .status(err.status || 500)
      .json({ error: err.message || 'Something broke!' });
  }

  next();
});
