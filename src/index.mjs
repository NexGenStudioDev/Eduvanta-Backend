import io from './config/Socket/SocketServer.mjs';
import express from 'express';
import app from './routes/app.mjs';
import path from 'path';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import SocketEvent from './config/Socket/SocketEvent.mjs';
import Socket_Middleware from './config/Socket/SocketMiddleWare.mjs';

app.use(cookieParser());

// System health probe
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'healthy' : 'starting',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
 
    res.status(200).json({
      name: 'Eduvanta Backend API Engine',
      tagline: 'Where Knowledge Finds Its Future.',
      status: 'online',
      port: Number(process.env.PORT) || 3000,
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

io.use((socket, next) => Socket_Middleware(socket, next));
io.on('connection', (socket) => SocketEvent(socket));

app.use((err, req, res, next) => {

  if (err) {
    console.error(err.stack || err);
    return res
      .status(err.status || 500)
      .json({ error: err.message || 'Something broke!' });
  }

  next();
});
