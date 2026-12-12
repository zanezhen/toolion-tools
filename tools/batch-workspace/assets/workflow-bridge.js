(function(){
  'use strict';

  var CHANNEL = 'toolion-workspace';
  var bc = null;
  var pendingUpstream = null;   // {resolve, reject}
  var upstreamData = null;      // 缓存的上游数据 {headers, rows, summary, sourceStep}
  var ctx = null;               // {project, step, tool}

  function parseParams(){
    var params = {};
    try{ var s = location.search.slice(1); if(s){ s.split('&').forEach(function(kv){ var i=kv.indexOf('='); if(i>=0){ params[kv.slice(0,i)] = decodeURIComponent(kv.slice(i+1)); } }); } }
    catch(e){}
    return params;
  }

  function log(msg){
    try{ console.log('[WorkflowBridge] ' + msg); }catch(e){}
  }

  function ensureChannel(){
    if(bc) return bc;
    if(typeof BroadcastChannel === 'undefined'){
      log('BroadcastChannel 不可用，工作流跨页通信降级');
      return null;
    }
    bc = null;
    try{
      bc = new BroadcastChannel(CHANNEL);
    }catch(e){
      log('BroadcastChannel 创建失败，工作流跨页通信降级');
      return null;
    }
    bc.onmessage = function(ev){
      var m = ev.data || {};
      if(!m || m.type !== 'workflow:data') return;
      if(!ctx || m.project !== ctx.project || m.step !== ctx.step) return;   // 仅接收属于当前项目/步骤的数据
      // 工作区回传的上游数据
      if(pendingUpstream){
        pendingUpstream.resolve(m.payload);
        pendingUpstream = null;
      } else {
        upstreamData = m.payload;
      }
      if(typeof window.__wbOnData === 'function') window.__wbOnData(m.payload);
    };
    return bc;
  }

  var WorkflowBridge = {
    version: '1.0.0',

    init: function(opts){
      opts = opts || {};
      var p = parseParams();
      if(p.channel){ CHANNEL = p.channel; bc = null; }   // 工作区通过 ?channel= 指定通道（电商/财务隔离）
      ctx = {
        project: p.project || null,
        step: p.step || null,
        tool: opts.tool || p.tool || null
      };
      ensureChannel();
      if(bc && ctx.project && ctx.step && ctx.tool){
        bc.postMessage({ type: 'workflow:ready', project: ctx.project, step: ctx.step, tool: ctx.tool });
        log('已发送 workflow:ready, tool=' + ctx.tool);
      }
      return ctx;
    },

    isInWorkflow: function(){
      return !!ctx && !!ctx.project && !!ctx.step && !!ctx.tool;
    },

    getContext: function(){
      return ctx ? Object.assign({}, ctx) : null;
    },

    requestUpstream: function(){
      if(!bc){
        return Promise.reject(new Error('BroadcastChannel 不可用'));
      }
      if(!ctx || !ctx.project || !ctx.step){
        return Promise.reject(new Error('不在工作流上下文中'));
      }
      return new Promise(function(resolve, reject){
        pendingUpstream = { resolve: resolve, reject: reject };
        bc.postMessage({ type: 'workflow:request', project: ctx.project, step: ctx.step, tool: ctx.tool });
        // 超时兜底
        setTimeout(function(){
          if(pendingUpstream){
            pendingUpstream = null;
            reject(new Error('工作区未在 5 秒内回传上游数据'));
          }
        }, 5000);
      });
    },

    onDataReceived: function(cb){
      if(typeof cb !== 'function') return;
      window.__wbOnData = cb;
      // 如果已经有缓存的上游数据，立即回调
      if(upstreamData){
        cb(upstreamData);
        upstreamData = null;
      }
    },

    sendResult: function(payload){
      if(!bc){
        log('BroadcastChannel 不可用，sendResult 无法发送');
        return;
      }
      if(!ctx || !ctx.project || !ctx.step || !ctx.tool){
        log('不在工作流上下文中，sendResult 被忽略');
        return;
      }
      var msg = {
        type: 'workflow:result',
        project: ctx.project,
        step: ctx.step,
        tool: ctx.tool,
        payload: payload || {},
        ts: Date.now()
      };
      bc.postMessage(msg);
      log('已发送 workflow:result, tool=' + ctx.tool);
    },

    sendError: function(msg){
      if(!bc) return;
      if(!ctx || !ctx.project || !ctx.step || !ctx.tool) return;
      bc.postMessage({
        type: 'workflow:error',
        project: ctx.project,
        step: ctx.step,
        tool: ctx.tool,
        msg: String(msg || ''),
        ts: Date.now()
      });
      log('已发送 workflow:error, tool=' + ctx.tool);
    }
  };

  window.WorkflowBridge = WorkflowBridge;

  // 兼容旧调用名
  window.notifyWorkflow = function(payload){
    WorkflowBridge.sendResult(payload);
  };

})();
