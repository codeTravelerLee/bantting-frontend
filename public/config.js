// 로컬 개발용 기본값. qa/prod에서는 k8s ConfigMap이 이 파일을 덮어씀 (FE-08).
// 이미지 하나로 모든 환경에 배포하려고 빌드 시점 환경변수 대신 런타임 설정을 씀.
// 비밀값을 넣지 않음. 브라우저에 그대로 노출됨.
window.__BANTTING_CONFIG__ = {
  env: 'local',
  apiBaseUrl: '',
  kakaoJsKey: '',
}
