import { createActor } from 'xstate';
import { devFlowMachine } from './src/dev_flow/machines/dev_flow.ts';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise(resolve => rl.question(prompt, resolve));
}

function getMetaValue(snapshot, metaKey) {
  const meta = snapshot.getMeta();
  return meta[`dev-flow.${snapshot.value}`]?.[metaKey]
}

async function testMachine() {
  console.log('🚀 Testing Dev Flow State Machine\n');
  
  // Get workspace name from user
  const workspaceName = await question('Enter workspace name (or press enter for "test-workspace"): ');
  const finalWorkspaceName = workspaceName.trim() || 'test-workspace';
  
  console.log(`\n📁 Creating actor with workspace: ${finalWorkspaceName}`);
  
  // Create actor with input
  const actor = createActor(devFlowMachine, {
    input: {
      workspaceName: finalWorkspaceName,
      workspacePath: null
    },
    // snapshot: {
    //   "status": "done",
    //   "context": {
    //     "workspacePath": "/Users/codylandry/.devflow/workspaces/test",
    //     "workspaceName": "test"
    //   },
    //   "value": "researching",
    //   "children": {},
    //   "historyValue": {},
    //   "tags": []
    // }

  });
  
  // Subscribe to state changes
  let previousSnapshot = actor.getSnapshot();
  actor.subscribe(snapshot => {
    console.log('\n📊 State Update:');
    
    // Log transition if state changed
    if (previousSnapshot && previousSnapshot.value !== snapshot.value) {
      console.log(`  🔄 Transition: ${previousSnapshot.value} → ${snapshot.value}`);
    }

    console.log('💬PROMPT:', getMetaValue(snapshot, 'prompt'));

    console.log(`  Current State: ${snapshot.value}`);
    console.log('  Context:', JSON.stringify(snapshot.context, null, 2));
    
    if (snapshot.status === 'done') {
      console.log('  Output:', JSON.stringify(snapshot.output, null, 2));
      console.log('\n✅ Machine completed!');
      rl.close();
    }
    
    previousSnapshot = snapshot;
  });
  
  // Start the machine
  console.log('\n▶️  Starting machine...');

  const finalStatePromise = new Promise(resolve => {
    actor.subscribe(state => {
      if (state.status === 'done') {
        resolve(state);
      }
    });
  });

  actor.start();

  await new Promise(res => setTimeout(res, 10000)); // Wait a moment for initial state
  console.log('\n➡️ Sending CONTINUE event to machine...');
  actor.send({type: 'CONTINUE'});
  
  // Wait for completion
  const finalState = await finalStatePromise;

  console.log('\n🎉 Final state reached!');
  console.log('Final state value:', finalState.value);
  console.log('Final context:', JSON.stringify(finalState, null, 2));
  
  process.exit(0);
}

// Handle errors
testMachine().catch(error => {
  console.error('\n❌ Error testing machine:', error);
  rl.close();
  process.exit(1);
});

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n\n👋 Goodbye!');
  rl.close();
  process.exit(0);
});