// pm2 template (no real values; secrets live in .env only).
module.exports = {
  apps: [{
    name: "chat-topic-bot",
    script: "dist/src/index.js",
    cwd: __dirname + "/..",
    instances: 1,
    exec_mode: "fork",
    autorestart: true,
    watch: false,
    max_memory_restart: "200M",
    kill_timeout: 5000,
    node_args: "--env-file=.env",
    env: { NODE_ENV: "production" },
  }],
};
