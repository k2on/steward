# The web app, the API server (one bundled file) and zero-cache, as commands.
{
  lib,
  stdenvNoCC,
  bun,
  nodejs,
  cacert,
  makeWrapper,
}:
let
  root = ../.;
  # bun's downloads, pinned by hash. Update the hashes when bun.lock changes:
  # set one to lib.fakeHash and build.
  # Every platform's binaries are fetched, so the hash is the same everywhere.
  deps =
    name: hash: flags:
    stdenvNoCC.mkDerivation {
      name = "steward-${name}-deps";
      src = lib.fileset.toSource {
        inherit root;
        fileset = lib.fileset.unions [
          ../package.json
          ../bun.lock
          ../apps/client/package.json
          ../apps/server/package.json
          ../packages/auth-sync/package.json
          ../packages/zero/package.json
        ];
      };
      nativeBuildInputs = [ bun ];
      SSL_CERT_FILE = "${cacert}/etc/ssl/certs/ca-bundle.crt";
      buildPhase = ''
        export HOME=$TMPDIR
        bun install --frozen-lockfile --ignore-scripts --linker hoisted --cpu '*' --os '*' ${flags}
      '';
      installPhase = ''
        mkdir $out
        find . -name node_modules -prune -print0 | xargs -0 cp -r --parents -t $out
      '';
      dontFixup = true;
      outputHashMode = "recursive";
      outputHashAlgo = "sha256";
      outputHash = hash;
    };
  buildDeps = deps "build" "sha256-XTgrLIvQYEtMbeFbNU1nEQ+CPgXyK8SbXZChc7QAx+g=" "";
  runtimeDeps = deps "runtime" "sha256-mB8DGbW6FiGey2PaRrMqH8MLeY/8iO2Wc0pQDpvQthQ=" "--production --filter @steward/server";
in
stdenvNoCC.mkDerivation {
  pname = "steward";
  version = "0.1.0";
  src = lib.fileset.toSource {
    inherit root;
    fileset = lib.fileset.unions [
      ../package.json
      ../bun.lock
      ../tsconfig.base.json
      ../apps
      ../packages
    ];
  };
  nativeBuildInputs = [
    bun
    nodejs
    makeWrapper
  ];
  buildPhase = ''
    runHook preBuild
    export HOME=$TMPDIR CI=1 EXPO_NO_TELEMETRY=1 EXPO_OFFLINE=1
    cp -r ${buildDeps}/. .
    chmod -R u+w .
    patchShebangs node_modules
    bun run generate
    (cd apps/client && node ../../node_modules/expo/bin/cli export --platform web --max-workers $NIX_BUILD_CORES --output-dir $TMPDIR/web)
    bun build apps/server/src/index.ts --target bun --outfile $TMPDIR/server.js
    runHook postBuild
  '';
  installPhase = ''
    runHook preInstall
    mkdir -p $out/share/steward $out/bin
    cp -r $TMPDIR/web $TMPDIR/server.js apps/server/migrations $out/share/steward/
    makeWrapper ${lib.getExe bun} $out/bin/steward-server \
      --add-flags $out/share/steward/server.js \
      --set-default WEB_DIR $out/share/steward/web \
      --set-default MIGRATIONS_DIR $out/share/steward/migrations
    # It starts its workers with the node on PATH.
    makeWrapper ${lib.getExe nodejs} $out/bin/steward-zero \
      --add-flags ${runtimeDeps}/node_modules/@rocicorp/zero/out/zero/src/cli.js \
      --prefix PATH : ${lib.makeBinPath [ nodejs ]}
    runHook postInstall
  '';
  meta.mainProgram = "steward-server";
}
