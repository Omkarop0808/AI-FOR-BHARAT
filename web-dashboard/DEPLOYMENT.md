# Deployment Guide

This guide covers deploying the CodePartner Web Dashboard to production.

## Prerequisites

- Node.js 18+ installed
- AWS CLI configured (for AWS deployments)
- Production environment variables configured
- AWS resources deployed (Cognito, API Gateway, Lambda, DynamoDB)

## Build Process

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Production Environment

Create a `.env.production` file with production values:

```env
# AWS Cognito Configuration
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx

# API Gateway Configuration
VITE_API_GATEWAY_URL=https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/prod

# Application Configuration
VITE_APP_NAME=CodePartner Dashboard
VITE_APP_VERSION=1.0.0
```

### 3. Build for Production

```bash
npm run build
```

This creates an optimized production build in the `dist` directory with:
- Minified JavaScript and CSS
- Code splitting for optimal loading
- Source maps for debugging
- Optimized assets

## Deployment Options

### Option 1: AWS S3 + CloudFront (Recommended)

#### Step 1: Create S3 Bucket

```bash
# Create bucket
aws s3 mb s3://codepartner-dashboard

# Enable static website hosting
aws s3 website s3://codepartner-dashboard --index-document index.html --error-document index.html
```

#### Step 2: Configure Bucket Policy

Create `bucket-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::codepartner-dashboard/*"
    }
  ]
}
```

Apply policy:

```bash
aws s3api put-bucket-policy --bucket codepartner-dashboard --policy file://bucket-policy.json
```

#### Step 3: Upload Build

```bash
# Upload files
aws s3 sync dist/ s3://codepartner-dashboard --delete

# Set cache headers for assets
aws s3 cp s3://codepartner-dashboard/assets s3://codepartner-dashboard/assets \
  --recursive --metadata-directive REPLACE \
  --cache-control "public, max-age=31536000, immutable"
```

#### Step 4: Create CloudFront Distribution

```bash
# Create distribution (replace BUCKET_URL with your S3 website endpoint)
aws cloudfront create-distribution \
  --origin-domain-name codepartner-dashboard.s3-website-us-east-1.amazonaws.com \
  --default-root-object index.html
```

Configure CloudFront:
- Enable HTTPS only
- Set custom error response: 404 → /index.html (for SPA routing)
- Enable compression
- Set cache behaviors for /assets/* (long cache)

#### Step 5: Update DNS

Point your domain to the CloudFront distribution:
- Create CNAME record: `dashboard.codepartner.com` → CloudFront domain
- Or use Route 53 alias record

### Option 2: Vercel

#### Step 1: Install Vercel CLI

```bash
npm install -g vercel
```

#### Step 2: Deploy

```bash
# Login to Vercel
vercel login

# Deploy
vercel --prod
```

#### Step 3: Configure Environment Variables

In Vercel dashboard:
1. Go to Project Settings → Environment Variables
2. Add all variables from `.env.production`
3. Redeploy

### Option 3: Netlify

#### Step 1: Install Netlify CLI

```bash
npm install -g netlify-cli
```

#### Step 2: Deploy

```bash
# Login to Netlify
netlify login

# Deploy
netlify deploy --prod --dir=dist
```

#### Step 3: Configure

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    X-XSS-Protection = "1; mode=block"
    Referrer-Policy = "strict-origin-when-cross-origin"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

## Post-Deployment

### 1. Verify Deployment

- [ ] Visit the deployed URL
- [ ] Test login with Cognito credentials
- [ ] Verify API calls work
- [ ] Test all major features
- [ ] Check responsive design on mobile
- [ ] Test in different browsers

### 2. Performance Check

Run Lighthouse audit:

```bash
# Install Lighthouse
npm install -g lighthouse

# Run audit
lighthouse https://your-domain.com --view
```

Target scores:
- Performance: 90+
- Accessibility: 95+
- Best Practices: 95+
- SEO: 90+

### 3. Security Check

- [ ] Verify HTTPS is enforced
- [ ] Check CSP headers are set
- [ ] Test session timeout (60 minutes)
- [ ] Verify no sensitive data in localStorage
- [ ] Check API authentication works

### 4. Monitoring Setup

Configure monitoring:
- **CloudWatch**: Monitor API Gateway and Lambda metrics
- **Sentry**: Track frontend errors (optional)
- **Google Analytics**: Track usage (optional)

## Continuous Deployment

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        env:
          VITE_AWS_REGION: ${{ secrets.AWS_REGION }}
          VITE_COGNITO_USER_POOL_ID: ${{ secrets.COGNITO_USER_POOL_ID }}
          VITE_COGNITO_CLIENT_ID: ${{ secrets.COGNITO_CLIENT_ID }}
          VITE_API_GATEWAY_URL: ${{ secrets.API_GATEWAY_URL }}
          
      - name: Deploy to S3
        run: |
          aws s3 sync dist/ s3://codepartner-dashboard --delete
          aws cloudfront create-invalidation --distribution-id ${{ secrets.CLOUDFRONT_DIST_ID }} --paths "/*"
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          AWS_REGION: ${{ secrets.AWS_REGION }}
```

## Rollback Procedure

If issues occur after deployment:

### S3 + CloudFront

```bash
# Restore previous version
aws s3 sync s3://codepartner-dashboard-backup/ s3://codepartner-dashboard --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

### Vercel/Netlify

Use the platform's built-in rollback feature:
- Vercel: Deployments → Previous deployment → Promote to Production
- Netlify: Deploys → Previous deploy → Publish deploy

## Troubleshooting

### Build Fails

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json dist
npm install
npm run build
```

### API Calls Fail After Deployment

- Check CORS configuration on API Gateway
- Verify environment variables are set correctly
- Check CloudFront is forwarding headers properly
- Verify Cognito domain is whitelisted

### Assets Not Loading

- Check S3 bucket policy allows public read
- Verify CloudFront cache behaviors
- Check asset paths in build output
- Clear CloudFront cache

### Session Timeout Issues

- Verify Cognito token expiry settings
- Check session timeout values in code
- Test with browser dev tools (Application → Session Storage)

## Maintenance

### Regular Tasks

- **Weekly**: Check CloudWatch logs for errors
- **Monthly**: Review Lighthouse scores
- **Quarterly**: Update dependencies (`npm update`)
- **As needed**: Rotate AWS credentials

### Updating Dependencies

```bash
# Check for updates
npm outdated

# Update non-breaking changes
npm update

# Update major versions (test thoroughly)
npm install package@latest
```

### Backup Strategy

- **Code**: Git repository (GitHub/GitLab)
- **Build artifacts**: S3 versioning enabled
- **Environment config**: Secure secrets manager
- **Database**: DynamoDB point-in-time recovery enabled

## Support

For deployment issues:
1. Check CloudWatch logs for API errors
2. Review browser console for frontend errors
3. Verify all environment variables are set
4. Test API endpoints directly with curl/Postman
5. Check AWS service health dashboard
