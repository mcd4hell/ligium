// PM2 ile Docker'sız çalıştırma: npm run build && pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "ligium",
      cwd: __dirname,
      script: ".next/standalone/server.js",
      node_args: "--env-file=.env",
      env: { NODE_ENV: "production", PORT: 3000, HOSTNAME: "127.0.0.1", DATA_DIR: __dirname + "/data" },
      max_memory_restart: "512M",
    },
  ],
};
