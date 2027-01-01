export function isEarlierTermVersion(candidate: string, published: string) {
  const parse = (version: string) => {
    const match = /^v(\d+)\.(\d+)$/.exec(version);
    if (!match) throw new Error("지원하지 않는 약관 버전 형식입니다.");
    return { major: BigInt(match[1]), minor: BigInt(match[2]) };
  };
  const draft = parse(candidate);
  const current = parse(published);
  return (
    draft.major < current.major ||
    (draft.major === current.major && draft.minor < current.minor)
  );
}
