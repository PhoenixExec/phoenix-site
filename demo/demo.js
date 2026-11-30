// esteban ocon 10 second penalty for this race condition
(() => {
  const files = {'Welcome.luau': "print(\"phoenix online\")\n", 'Notes.luau': ''};
  const accounts = [{id:'sample-one',userId:1001,username:'ExampleUser',displayName:'Example User',hasSession:true,hasSavedLogin:true},{id:'sample-two',userId:1002,username:'SecondAccount',displayName:'Second Account',hasSession:true,hasSavedLogin:true}];
  let deliver = () => {}, multiInstance = true;
  const log = text => deliver({type:'log',level:'info',text,ts:new Date().toLocaleTimeString('en-GB')});
  const accountState = () => deliver({type:'accounts',busy:false,multiInstance,accounts,health:{'sample-one':{session:'Valid',presence:'In game'},'sample-two':{session:'Valid',presence:'Online'}},statuses:{}});
  window.chrome = window.chrome || {};
  window.chrome.webview = {
    addEventListener(type, callback) { deliver = message => callback({data:message}); },
    postMessage({action,payload={}}) { setTimeout(() => {
      if(action === 'ready') {
        deliver({type:'init',state:{scripts:Object.keys(files),connectionState:'connected',robloxPid:12040,modulePort:6969,consoleUp:true,clients:[{pid:12040,name:'Roblox',username:'ExampleUser',displayName:'Example User',attached:true},{pid:12110,name:'Roblox',username:'SecondAccount',displayName:'Second Account',attached:true}]}});
        const seed = () => { if(!monacoReady) return setTimeout(seed,50); const doc=activeDocument();doc.name='Welcome.luau';doc.path='Welcome.luau';doc.body=files[doc.name];doc.savedBody=doc.body;doc.model.setValue(doc.body);renderTabs();renderScripts();log('Interactive preview ready. Explore Editor, Accounts and Settings.'); }; seed();
      } else if(action === 'accountsState' || action === 'checkAccounts' || action === 'refreshSessions') {accountState();}
      else if(action === 'setMultiInstance') {multiInstance=payload.enabled;accountState();}
      else if(action === 'selectClient') deliver({type:'state',delta:{robloxPid:payload.pid}});
      else if(action === 'readScript') deliver({type:'scriptLoaded',name:payload.name,body:files[payload.name]||'',requestId:payload.requestId});
      else if(action === 'saveScript') {files[payload.name]=payload.body;deliver({type:'scriptSaved',name:payload.name,requestId:payload.requestId});deliver({type:'scripts',scripts:Object.keys(files)});}
      else if(action === 'deleteScript') {delete files[payload.name];deliver({type:'scriptDeleted',name:payload.name});deliver({type:'scripts',scripts:Object.keys(files)});}
      else if(action === 'execute') log('Preview: Run selected. Script execution is available in the desktop app.');
      else if(action === 'inject') log('Preview: sample client selected. Attach is available in the desktop app.');
      else if(action === 'windowCommand' || action === 'windowPreference') return;
      else deliver({type:'actionError',message:'This is a browser preview. This action is available in the Phoenix desktop app.'});
    },0); }
  };
})();
