import { spawnSync } from 'node:child_process'

const profile = 'rowproof'
const env = { ...process.env, AWS_PROFILE:profile, AWS_PAGER:'', AWS_AMPLIFY_TELEMETRY:'0' }

function run(args, capture = false) {
  const result = spawnSync('aws', args, {
    stdio: capture ? ['inherit','pipe','inherit'] : 'inherit', encoding:'utf8', env, shell:false
  })
  if (result.error) {
    console.error('Could not start AWS CLI v2. See the deployment section in README.md.')
    process.exit(1)
  }
  if (args[0] === 'configure' && (result.status !== 0 || !result.stdout.trim())) {
    console.error('Set the region on the rowproof profile first. See the deployment section in README.md.')
    process.exit(1)
  }
  if (result.status !== 0) process.exit(result.status ?? 1)
  return result.stdout?.trim()
}

const command = process.argv[2]
if (!['login','status'].includes(command)) {
  console.error('Use npm run aws:login or npm run aws:status.')
  process.exit(1)
}
run(['--version'])
const region = run(['configure','get','region','--profile',profile], true)
const options = ['--profile', profile, '--region', region]
console.log('RowProof | '+region+' | profile '+profile)
if (command === 'login') {
  console.log('Leave this terminal open. Choose your intended AWS account and review the CLI connection request.')
  console.log('Never send the sign-in link or authorization code to another person.')
  run(['login', ...options, ...(process.argv.includes('--remote') ? ['--remote'] : [])])
}
const identity = JSON.parse(run(['sts','get-caller-identity',...options,'--output','json'], true))
console.log('AWS sign-in verified for account ending in '+identity.Account.slice(-4)+'.')
if (identity.Arn.endsWith(':root')) {
  console.warn('Root session detected. Use a limited IAM role for routine deployments.')
}
run(['amplifygen3','app','list',...options,'--output','json'], true)
console.log('Amplify Gen 3 read access verified in '+region+'.')
console.log('This check does not create apps or test deployment permissions.')
