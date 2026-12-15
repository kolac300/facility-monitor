#!/usr/bin/env bash
# Run once in AWS CloudShell.
# Creates a role that only GitHub Actions of this repository, on the main branch, can assume.
# The role can do two things: update the getReadings code and put files into the site bucket.
set -euo pipefail

REPO_SUB="repo:kolac300@94644132/facility-monitor@1498201752:ref:refs/heads/main"
REGION="eu-north-1"
FUNCTION="getReadings"
BUCKET="facility-monitor-web-4821"
ROLE="github-deploy-facility-monitor"
HOST="token.actions.githubusercontent.com"

ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
PROVIDER="arn:aws:iam::$ACCOUNT:oidc-provider/$HOST"

# 1. Make AWS trust tokens issued by GitHub
aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$PROVIDER" >/dev/null 2>&1 ||
  aws iam create-open-id-connect-provider --url "https://$HOST" --client-id-list sts.amazonaws.com >/dev/null

# 2. Who can assume the role
TRUST=$(cat <<JSON
{"Version":"2012-10-17","Statement":[{"Effect":"Allow",
 "Principal":{"Federated":"$PROVIDER"},
 "Action":"sts:AssumeRoleWithWebIdentity",
 "Condition":{"StringEquals":{"$HOST:aud":"sts.amazonaws.com","$HOST:sub":"$REPO_SUB"}}}]}
JSON
)
if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE" --policy-document "$TRUST"
else
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$TRUST" >/dev/null
fi

# 3. What the role can do
PERMS=$(cat <<JSON
{"Version":"2012-10-17","Statement":[
 {"Effect":"Allow","Action":["lambda:UpdateFunctionCode","lambda:GetFunction"],
  "Resource":"arn:aws:lambda:$REGION:$ACCOUNT:function:$FUNCTION"},
 {"Effect":"Allow","Action":"s3:PutObject","Resource":"arn:aws:s3:::$BUCKET/*"}]}
JSON
)
aws iam put-role-policy --role-name "$ROLE" --policy-name deploy --policy-document "$PERMS"

echo "DONE: arn:aws:iam::$ACCOUNT:role/$ROLE"
