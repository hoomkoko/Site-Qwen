module.exports = {
  apps: [
    {
      name: "sealand",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: "/var/www/sealand",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      // Log configuration
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      error_file: "/var/www/sealand/logs/pm2-error.log",
      out_file: "/var/www/sealand/logs/pm2-out.log",
      merge_logs: true,
      max_size: "10M",
      // Restart policy
      max_restarts: 10,
      restart_delay: 5000,
      watch: false,
      // Graceful shutdown
      kill_timeout: 5000,
      listen_timeout: 10000,
    },
  ],
};
