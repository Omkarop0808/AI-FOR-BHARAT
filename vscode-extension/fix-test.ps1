$content = Get-Content "src/test/unit/audioPlayerEnhanced.test.ts" -Raw
$content = $content -replace 'mockGuardianAPI\.getContext\.mockResolvedValue\(\{ patterns: \[\] \}\);', 'mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());'
$content = $content -replace 'mockGuardianAPI\.submitFeedback\.mockResolvedValue\(\{ success: true \}\);', 'mockGuardianAPI.submitFeedback.mockResolvedValue(createMockFeedbackResponse());'
Set-Content "src/test/unit/audioPlayerEnhanced.test.ts" -Value $content
