import './config/env'; // loads .env and refuses to start without valid JWT secrets
import app from './app';

const PORT = process.env.PORT || 5000;

app.listen(PORT, (error?: Error) => {
  // Express 5 reports a failed start here; without this check the process exits silently ("clean exit")
  if (error) {
    const inUse = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
    console.error(inUse
      ? `Port ${PORT} is already in use: the server is probably already running in another window. Close it (or restart the laptop) and start again.`
      : `Server failed to start: ${error.message}`);
    process.exit(1);
  }
  console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
