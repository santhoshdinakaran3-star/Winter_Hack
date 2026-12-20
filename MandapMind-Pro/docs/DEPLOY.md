# AWS deployment and rollback

This is an optional paid deployment into the account selected by the AWS CLI. Run from MandapMind-Pro using Node 20.20+ and AWS CLI v2. The target defaults to ap-south-1. No account credentials belong in source files.

1. In PowerShell run aws sts get-caller-identity. Confirm the account yourself. If using IAM Identity Center, sign in with aws sso login --profile YOUR_PROFILE and set $env:AWS_PROFILE to the same profile. The deployment identity needs permission to provision CloudFormation, S3, IAM roles, Lambda, API Gateway, DynamoDB and logs.
2. Run .\\Deploy-AWS.cmd or run npm ci, npm test and npm run deploy. The CLI creates a private packaging bucket named mandapmind-artifacts-ACCOUNT-REGION if missing. It packages only the allowlisted files, then deploys stack mandapmind-winter. It uses a per-account password stored locally under .build. Only its SHA-256 digest enters the template. Do not share .build or commit it. Use the same workspace for redeployment to preserve the password.
3. Wait for the printed HTTPS address and PASS. The verification checks a login challenge, authenticated HTML and a successful event-list read. Sign in with username manager and the password from the file path printed by the script. An empty event list is normal. Create a demo event in AWS, reload, and verify the audit. The deployment never uploads local guest data.
4. Optional Bedrock mode uses amazon.nova-lite-v1:0 with the Lambda runtime SDK. Check account access and model availability before demonstrating it. A different model requires updating both the model ID and IAM resource in template.yaml. No Ollama service is expected on Lambda.
5. CloudWatch Logs stores Lambda logs for seven days. Search for GuestsMoved and Phase. The Audit page shows the same metric format. An unauthorised response, blank event or model access error must be investigated before claiming that capability in the video.

## Validation and cleanup

npm run build creates .build/function without AWS access. cfn-lint template.yaml validates the SAM template. The tests run the Lambda handler with an in-memory substitute for DynamoDB and synthetic requests. They do not prove deployment.

To remove the stack, run aws cloudformation delete-stack --stack-name mandapmind-winter --region ap-south-1 and wait for deletion. DynamoDB is retained on purpose. Review and remove the retained table and packaging objects separately when data is no longer needed. A retained table or bucket can continue to incur charges. Use your chosen region if different.
