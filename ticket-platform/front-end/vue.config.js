// Automatically being called from npx vue-cli-service serve
console.log('This file vue.config.js has been called');

const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  lintOnSave: false
})

