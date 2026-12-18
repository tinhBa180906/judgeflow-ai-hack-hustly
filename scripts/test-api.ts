import { DEMO_SUBMISSIONS, OFFICIAL_HACK_HUSTLY_RUBRIC } from '../src/data/demoData.ts';
import type {
  ApiErrorResponse,
  EvaluateSubmissionResponse,
  ExtractRubricResponse,
  GenerateFeedbackResponse,
  HealthCheckResponse,
  SubmissionEvaluation,
} from '../src/types/judgeflow.ts';
import { calculateDeterministicScore } from '../api/_lib/schemas.ts';

const API_BASE = process.env.API_BASE_URL ?? 'http://localhost:3001';

const SAMPLE_BOOKLET_TEXT = `THỂ LỆ CHÍNH THỨC CUỘC THI HACK@HUSTLY 2026 — ĐƠN VỊ TỔ CHỨC: hustlyspace
Mục tiêu: Xây dựng giải pháp AI thực tế cho nền tảng hustlyspace theo 1 trong 3 hướng: Enhance, Expand, hoặc Pivot.

QUY ĐỊNH BẮT BUỘC (COMPLIANCE):
1. Đội thi gồm 2–3 thành viên.
2. Link Prototype tương tác phải đặt ở dòng 1 của Founder Memo (không chấp nhận slide tĩnh).
3. Founder Memo tối đa 1 trang A4, trả lời đủ 5 câu hỏi; Câu 1 bắt buộc có ảnh chụp màn hình sản phẩm thật.
4. Video demo tối đa 3 phút (180 giây).
5. Chọn 1 trong 3 hướng (Enhance / Expand / Pivot) và ứng dụng AI thực chất.
6. Tuyệt đối không dùng dữ liệu cá nhân thật của người dùng hustlyspace (chỉ dùng dữ liệu công khai hoặc mô phỏng).

TIÊU CHÍ CHẤM ĐIỂM (TỔNG 100%):
1. Tính thực tế (25%): Mức 1 = Cần nguồn lực hoặc dữ liệu hustlyspace không có, khó triển khai | Mức 3 = Triển khai được nhưng cần làm lại nhiều | Mức 5 = Gắn vào hustlyspace được ngay, chi phí hợp lý, ship được trong 1–3 tháng.
2. Insight (20%): Mức 1 = Vấn đề hiển nhiên, team đã biết sẵn | Mức 3 = Có góc nhìn hợp lý, có bằng chứng từ người dùng | Mức 5 = Thấy được điều team chưa thấy, có bằng chứng thuyết phục (phỏng vấn, số liệu).
3. Tầm nhìn (20%): Mức 1 = Không rõ ai dùng, không rõ hướng đi tiếp | Mức 3 = Rõ người dùng, có hướng phát triển | Mức 5 = Có vòng lặp tăng trưởng, có người trả tiền, hợp với hướng dài hạn của hustlyspace.
4. Sáng tạo (15%): Mức 1 = Sao chép tính năng có sẵn ở nơi khác | Mức 3 = Có điểm mới trong ý tưởng hoặc cách làm | Mức 5 = Cách tiếp cận chưa ai làm, khiến giám khảo phải nghĩ lại về bài toán.
5. Hiểu sản phẩm (10%): Mức 1 = Chỉ đọc landing page, vấn đề nêu ra chung chung | Mức 3 = Đã dùng thật, chỉ ra 1–2 điểm nghẽn kèm ảnh chụp | Mức 5 = Dùng cả vai sinh viên lẫn vai BTC, hiểu vì sao điểm nghẽn tồn tại.
6. Prototype & AI (10%): Mức 1 = Flow đứt đoạn, nhiều màn hình không bấm được; AI chỉ là chatbot gắn thêm | Mức 3 = Đi hết flow chính, AI có vai trò rõ ràng (có thể mô phỏng) | Mức 5 = Dùng được thật, AI chạy với dữ liệu thật; bỏ AI đi thì ý tưởng không còn.`;

async function postJson<T>(
  endpoint: string,
  body: unknown
): Promise<{ status: number; data: T }> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function runTests(): Promise<void> {
  console.log('====================================================================');
  console.log('JudgeFlow AI — AG-02 Automated API Verification Suite');
  console.log(`Target API Base: ${API_BASE}`);
  console.log('====================================================================\n');

  // 0. Health Check
  const healthRes = await fetch(`${API_BASE}/api/health`);
  assert(healthRes.status === 200, `Expected GET /api/health HTTP 200, got ${healthRes.status}`);
  const health = (await healthRes.json()) as HealthCheckResponse;
  console.log(
    `[HEALTH] HTTP ${healthRes.status} | status=${health.status} | geminiConfigured=${health.geminiConfigured}\n`
  );

  // 0b. Deterministic Math Unit Verification
  const sampleScores: Record<string, number> = {
    practicality: 5,
    insight: 4,
    vision: 5,
    creativity: 4,
    'product-understanding': 5,
    'prototype-ai': 5,
  };
  const mathCheck = calculateDeterministicScore(OFFICIAL_HACK_HUSTLY_RUBRIC, sampleScores);
  assert(
    mathCheck.totalScore100 === 93.0,
    `Expected deterministic score 93.0, got ${mathCheck.totalScore100}`
  );
  console.log(
    `[UNIT: DETERMINISTIC SCORE MATH] PASS | [5,4,5,4,5,5] with [25,20,20,15,10,10] => totalScore100=${mathCheck.totalScore100.toFixed(1)}\n`
  );

  // Test Case 1: Validation (Empty payload -> HTTP 400)
  const tc1 = await postJson<ApiErrorResponse>('/api/extract-rubric', {});
  assert(tc1.status === 400, `TC1 expected HTTP 400, got ${tc1.status}`);
  assert(tc1.data.error?.code === 'VALIDATION_ERROR', `TC1 expected VALIDATION_ERROR`);
  console.log(
    `[TC1: VALIDATION EMPTY PAYLOAD] PASS | HTTP ${tc1.status} | code=${tc1.data.error.code} | message="${tc1.data.error.message}"`
  );

  // Test Case 1b: Oversized PDF Payload Guard (~3.7 MB decoded -> HTTP 413)
  const oversizedPdfBase64 = Buffer.alloc(3_800_000, 65).toString('base64');
  const tc1b = await postJson<ApiErrorResponse>('/api/extract-rubric', {
    pdfBase64: oversizedPdfBase64,
    mimeType: 'application/pdf',
    fileName: 'oversized-test.pdf',
  });
  assert(tc1b.status === 413, `TC1b expected HTTP 413, got ${tc1b.status}`);
  assert(tc1b.data.error?.code === 'PAYLOAD_TOO_LARGE', `TC1b expected PAYLOAD_TOO_LARGE`);
  console.log(
    `[TC1b: OVERSIZED PDF GUARD] PASS | HTTP ${tc1b.status} | code=${tc1b.data.error.code} | message="${tc1b.data.error.message}"\n`
  );

  const teamA = DEMO_SUBMISSIONS[0]; // BotQuick (Compliance FAIL)
  const teamC = DEMO_SUBMISSIONS[2]; // HustlyLens Studio (PASS / Strong)

  if (!health.geminiConfigured) {
    console.log('--- GEMINI_API_KEY NOT CONFIGURED: VERIFYING HTTP 503 HANDLING ---');

    const tc2Missing = await postJson<ApiErrorResponse>('/api/extract-rubric', {
      text: SAMPLE_BOOKLET_TEXT,
    });
    assert(tc2Missing.status === 503, `TC2 expected HTTP 503 without key, got ${tc2Missing.status}`);
    assert(tc2Missing.data.error?.code === 'MISSING_API_KEY', 'TC2 expected MISSING_API_KEY');
    console.log(
      `[TC2: extract-rubric] SKIPPED (MISSING_API_KEY) | Verified HTTP ${tc2Missing.status} code=${tc2Missing.data.error.code}`
    );

    const tc3Missing = await postJson<ApiErrorResponse>('/api/evaluate-submission', {
      rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
      submission: teamA,
    });
    assert(tc3Missing.status === 503, `TC3 expected HTTP 503 without key, got ${tc3Missing.status}`);
    assert(tc3Missing.data.error?.code === 'MISSING_API_KEY', 'TC3 expected MISSING_API_KEY');
    console.log(
      `[TC3: evaluate-submission] SKIPPED (MISSING_API_KEY) | Verified HTTP ${tc3Missing.status} code=${tc3Missing.data.error.code}`
    );

    const dummyEval: SubmissionEvaluation = {
      overallStatus: 'PASS',
      issues: [],
      criteriaEvaluations: OFFICIAL_HACK_HUSTLY_RUBRIC.criteria.map((c) => ({
        criterionId: c.id,
        criterionName: c.name,
        weight: c.weight,
        evidenceQuotes: [],
        strengths: ['Mẫu kiểm tra'],
        gaps: ['Mẫu kiểm tra'],
        suggestedRange: { min: 4, max: 5 },
        judgeGuidance: 'Kiểm tra khi chưa có API key.',
      })),
    };
    const tc4Missing = await postJson<ApiErrorResponse>('/api/generate-feedback', {
      rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
      submission: teamC,
      evaluation: dummyEval,
      judgeScores: sampleScores,
      judgeNotes: 'Bài làm tốt, rõ ràng.',
    });
    assert(tc4Missing.status === 503, `TC4 expected HTTP 503 without key, got ${tc4Missing.status}`);
    assert(tc4Missing.data.error?.code === 'MISSING_API_KEY', 'TC4 expected MISSING_API_KEY');
    console.log(
      `[TC4: generate-feedback] SKIPPED (MISSING_API_KEY) | Verified HTTP ${tc4Missing.status} code=${tc4Missing.data.error.code}\n`
    );

    console.log('SUMMARY: Validation, Payload Guard, Deterministic Math & 503 Error Mapping PASSED. Live Gemini calls SKIPPED (MISSING_API_KEY).');
    return;
  }

  // =========================================================================
  // LIVE GEMINI 2.5 FLASH TESTS
  // =========================================================================
  console.log('--- RUNNING LIVE GEMINI 2.5 FLASH API TESTS ---\n');

  // Test Case 2: POST /api/extract-rubric
  const tc2 = await postJson<ExtractRubricResponse>('/api/extract-rubric', {
    text: SAMPLE_BOOKLET_TEXT,
    fileName: 'HACK_HUSTLY_2026_Booklet.txt',
  });
  if (tc2.status !== 200) {
    console.error('[TC2 ERROR BODY]', JSON.stringify(tc2.data));
  }
  assert(tc2.status === 200, `TC2 expected HTTP 200, got ${tc2.status}`);
  const extractedRubric = tc2.data.rubric;
  const weightSum = extractedRubric.criteria.reduce((sum, c) => sum + c.weight, 0);
  assert(
    extractedRubric.criteria.length === 6,
    `TC2 expected 6 criteria, got ${extractedRubric.criteria.length}`
  );
  assert(weightSum === 100, `TC2 expected weight sum 100, got ${weightSum}`);
  console.log(
    `[TC2: POST /api/extract-rubric] PASS | HTTP ${tc2.status} | criteria=${extractedRubric.criteria.length} | weightSum=${weightSum}% | rules=${extractedRubric.mandatoryRules.length}`
  );
  console.log(
    `   Telemetry: model=${tc2.data.meta.model} | latency=${tc2.data.meta.latencyMs}ms | tokens=${tc2.data.meta.promptTokens}in/${tc2.data.meta.outputTokens}out (${tc2.data.meta.totalTokens} total) | cost=$${tc2.data.meta.estimatedCostUsd} (~${tc2.data.meta.estimatedCostVnd} VND)\n`
  );

  // Test Case 3a: POST /api/evaluate-submission on Team A (Compliance FAIL)
  const tc3a = await postJson<EvaluateSubmissionResponse>('/api/evaluate-submission', {
    rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
    submission: teamA,
  });
  if (tc3a.status !== 200) console.error('[TC3a ERROR BODY]', JSON.stringify(tc3a.data));
  assert(tc3a.status === 200, `TC3a expected HTTP 200, got ${tc3a.status}`);
  assert(
    tc3a.data.evaluation.overallStatus === 'FAIL',
    `TC3a expected Team A overallStatus=FAIL, got ${tc3a.data.evaluation.overallStatus}`
  );
  assert(tc3a.data.evaluation.issues.length >= 3, `TC3a expected >= 3 compliance issues`);
  console.log(
    `[TC3a: POST /api/evaluate-submission (Team A — BotQuick)] PASS | HTTP ${tc3a.status} | overallStatus=${tc3a.data.evaluation.overallStatus} | issues=${tc3a.data.evaluation.issues.length}`
  );
  console.log(
    `   Telemetry: latency=${tc3a.data.meta.latencyMs}ms | tokens=${tc3a.data.meta.promptTokens}in/${tc3a.data.meta.outputTokens}out (${tc3a.data.meta.totalTokens} total) | cost=$${tc3a.data.meta.estimatedCostUsd} (~${tc3a.data.meta.estimatedCostVnd} VND)`
  );
  console.log('   Team A Compliance Issues Excerpt:');
  for (const issue of tc3a.data.evaluation.issues) {
    console.log(`     - [${issue.severity}] (${issue.ruleId}) ${issue.reason}`);
  }
  console.log('');

  // Test Case 3b: POST /api/evaluate-submission on Team C (PASS / Strong)
  const tc3b = await postJson<EvaluateSubmissionResponse>('/api/evaluate-submission', {
    rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
    submission: teamC,
  });
  if (tc3b.status !== 200) console.error('[TC3b ERROR BODY]', JSON.stringify(tc3b.data));
  assert(tc3b.status === 200, `TC3b expected HTTP 200, got ${tc3b.status}`);
  assert(
    tc3b.data.evaluation.overallStatus === 'PASS',
    `TC3b expected Team C overallStatus=PASS, got ${tc3b.data.evaluation.overallStatus}`
  );
  assert(
    tc3b.data.evaluation.criteriaEvaluations.length === 6,
    `TC3b expected 6 criteria evaluations, got ${tc3b.data.evaluation.criteriaEvaluations.length}`
  );
  const criteriaWithQuotes = tc3b.data.evaluation.criteriaEvaluations.filter(
    (c) => c.evidenceQuotes.length > 0
  ).length;
  console.log(
    `[TC3b: POST /api/evaluate-submission (Team C — HustlyLens Studio)] PASS | HTTP ${tc3b.status} | overallStatus=${tc3b.data.evaluation.overallStatus} | criteriaWithQuotes=${criteriaWithQuotes}/6`
  );
  console.log(
    `   Telemetry: latency=${tc3b.data.meta.latencyMs}ms | tokens=${tc3b.data.meta.promptTokens}in/${tc3b.data.meta.outputTokens}out (${tc3b.data.meta.totalTokens} total) | cost=$${tc3b.data.meta.estimatedCostUsd} (~${tc3b.data.meta.estimatedCostVnd} VND)`
  );
  const sampleCriterion = tc3b.data.evaluation.criteriaEvaluations[0];
  console.log(
    `   Sample Criterion Evidence (${sampleCriterion.criterionName}, weight ${sampleCriterion.weight}%):`
  );
  if (sampleCriterion.evidenceQuotes[0]) {
    console.log(
      `     Quote [${sampleCriterion.evidenceQuotes[0].section}]: "${sampleCriterion.evidenceQuotes[0].quote}"`
    );
  }
  console.log(`     Guidance: ${sampleCriterion.judgeGuidance}`);

  // Quote-grounding check against Team C source text
  const sourceLower = (teamC.contentText ?? '').toLowerCase();
  let totalQuotes = 0;
  let exactMatches = 0;
  const sampleChecked: string[] = [];
  for (const ce of tc3b.data.evaluation.criteriaEvaluations) {
    for (const q of ce.evidenceQuotes) {
      totalQuotes += 1;
      const normalizedQuote = q.quote.trim().toLowerCase();
      const isExact = normalizedQuote.length > 0 && sourceLower.includes(normalizedQuote);
      if (isExact) exactMatches += 1;
      if (sampleChecked.length < 3) {
        sampleChecked.push(
          `     - [${isExact ? 'EXACT MATCH' : 'NOT EXACT'}] (${ce.criterionName} / ${q.section}): "${q.quote}"`
        );
      }
    }
  }
  console.log(
    `   Team C Quote-Grounding Audit: ${exactMatches}/${totalQuotes} exact verbatim substring matches`
  );
  for (const line of sampleChecked) {
    console.log(line);
  }
  console.log('');

  // Test Case 4: POST /api/generate-feedback on Team C
  const tc4 = await postJson<GenerateFeedbackResponse>('/api/generate-feedback', {
    rubric: OFFICIAL_HACK_HUSTLY_RUBRIC,
    submission: teamC,
    evaluation: tc3b.data.evaluation,
    judgeScores: sampleScores,
    judgeNotes: 'Đội thi hiểu rất sâu cả vai sinh viên và BTC, lộ trình 6 tuần thực tế. Cần kiểm chứng thêm độ ổn định khi xử lý PDF nhiều hình ảnh.',
  });
  if (tc4.status !== 200) console.error('[TC4 ERROR BODY]', JSON.stringify(tc4.data));
  assert(tc4.status === 200, `TC4 expected HTTP 200, got ${tc4.status}`);
  const card = tc4.data.feedbackCard;
  assert(card.totalScore100 === 93.0, `TC4 expected totalScore100=93.0, got ${card.totalScore100}`);
  assert(card.topStrengths.length === 2, `TC4 expected 2 topStrengths`);
  assert(card.actionableImprovements.length === 2, `TC4 expected 2 actionableImprovements`);
  assert(card.nextCompetitions.length === 2, `TC4 expected 2 nextCompetitions`);
  console.log(
    `[TC4: POST /api/generate-feedback] PASS | HTTP ${tc4.status} | totalScore100=${card.totalScore100.toFixed(1)} | strengths=${card.topStrengths.length} | improvements=${card.actionableImprovements.length} | nextCompetitions=${card.nextCompetitions.length}`
  );
  console.log(
    `   Telemetry: latency=${tc4.data.meta.latencyMs}ms | tokens=${tc4.data.meta.promptTokens}in/${tc4.data.meta.outputTokens}out (${tc4.data.meta.totalTokens} total) | cost=$${tc4.data.meta.estimatedCostUsd} (~${tc4.data.meta.estimatedCostVnd} VND)`
  );
  console.log(`   Verified Badges: ${card.verifiedBadges.join(', ')}`);
  console.log(
    `   Next Competitions: ${card.nextCompetitions.map((c) => `${c.name} (${c.category})`).join(' | ')}\n`
  );

  const totalPerSubmissionVnd = Number(
    (tc3b.data.meta.estimatedCostVnd + tc4.data.meta.estimatedCostVnd).toFixed(2)
  );
  console.log('====================================================================');
  console.log(`ALL LIVE TESTS PASSED! Estimated end-to-end cost per submission (eval + feedback): ~${totalPerSubmissionVnd} VND`);
  console.log('====================================================================');
}

runTests().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err instanceof Error ? err.message : err);
  process.exit(1);
});
