import { createApp } from './app';
import { config } from './config';

createApp().listen(config.port, () => {
  console.log(`payflow-webhook-service listening on :${config.port}`);
});
