import { spawn } from 'node:child_process';
import './standalone.mjs';

const port=Number(process.env.FM_TEST_PORT||3210);
const dbPort=Number(process.env.FM_TEST_DB_PORT||55439);
const external=process.env.FM_TEST_DATABASE_URL;
const connection=external||'postgres://postgres:postgres@127.0.0.1:'+dbPort+'/postgres?max_pipeline=1';
const db=external?null:spawn(process.execPath,['scripts/test-db.mjs'],{stdio:['ignore','pipe','inherit']});
if(db)await new Promise((resolve,reject)=>{
  db.once('exit',code=>reject(new Error('Test database exited '+code)));
  db.stdout.on('data',data=>{process.stdout.write(data);if(String(data).includes('database ready'))resolve();});
});
const web=spawn(process.execPath,['.next/standalone/server.js'],{
  stdio:'inherit',
  env:{...process.env,HOSTNAME:'127.0.0.1',PORT:String(port),DATABASE_URL:connection, APP_ORIGIN:'http://127.0.0.1:'+port, TEST_DB_SINGLE_CONNECTION:external?'false':'true',
    PUBLIC_INDEXING:'false', LIVE_INTAKE:'false',NOTIFICATIONS_ENABLED:'false'},
});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{web.kill();db?.kill();process.exit(0);});
web.on('exit',code=>{db?.kill();process.exit(code??1);});
