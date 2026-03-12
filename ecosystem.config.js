// PM2 进程管理配置文件
// 用于生产环境部署

module.exports = {
  apps: [{
    name: 'xinchenshe',
    script: './server.js',
    instances: 2,  // 启动2个实例（集群模式）
    exec_mode: 'cluster',
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
    listen_timeout: 3000,
    kill_timeout: 5000
  }]
};