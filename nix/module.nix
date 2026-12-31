# services.steward: the web app and API server, and zero-cache beside it, on
# this host's Postgres. The Postgres needs wal_level = "logical", and the
# reverse proxy must send /sync/ to zeroPort and everything else to port.
self:
{
  config,
  lib,
  pkgs,
  ...
}:
let
  cfg = config.services.steward;
  name = "steward";
  port = default: description: lib.mkOption {
    type = lib.types.port;
    inherit default description;
  };
  common = {
    User = name;
    Group = name;
    StateDirectory = name;
    StateDirectoryMode = "0700";
    Slice = "system-steward.slice";
    Restart = "always";
    RestartSec = 5;

    # Open to the internet: it reaches this host's loopback and Postgres's
    # socket, nothing else on the network. The server gets a little more.
    IPAddressDeny = "any";
    IPAddressAllow = "localhost";
    RestrictAddressFamilies = [ "AF_UNIX" "AF_INET" "AF_INET6" "AF_NETLINK" ];
    CapabilityBoundingSet = "";
    LockPersonality = true;
    NoNewPrivileges = true;
    PrivateDevices = true;
    PrivateTmp = true;
    ProtectControlGroups = true;
    ProtectHome = true;
    ProtectKernelModules = true;
    ProtectKernelTunables = true;
    ProtectSystem = "strict";
    RestrictNamespaces = true;
    RestrictSUIDSGID = true;
  };
  # Through the socket (PGHOST), signed in as the unix user: no password.
  database = {
    ZERO_UPSTREAM_DB = "postgres:///${name}";
    PGHOST = "/run/postgresql";
    PGUSER = name;
  };
in
{
  options.services.steward = {
    enable = lib.mkEnableOption "Steward";
    package = lib.mkOption {
      type = lib.types.package;
      default = self.packages.${pkgs.stdenv.hostPlatform.system}.default;
      defaultText = lib.literalExpression "steward's own package";
    };
    baseURL = lib.mkOption {
      type = lib.types.str;
      example = "https://steward.example.com";
      description = "Where people reach the web app.";
    };
    oidc = {
      issuer = lib.mkOption {
        type = lib.types.str;
        description = "The OpenID provider people sign in with. Its callback is <baseURL>/api/auth/callback/oidc.";
      };
      clientId = lib.mkOption { type = lib.types.str; };
      clientSecretFile = lib.mkOption {
        type = lib.types.str;
        description = "A file with the client's secret; root's is fine.";
      };
    };
    claudeKeyFile = lib.mkOption {
      type = lib.types.nullOr lib.types.str;
      default = null;
      description = "A file with a key for the Claude API, for searches in one's own words; root's is fine.";
    };
    port = port 8080 "The web app, on loopback.";
    apiPort = port 3000 "What zero-cache calls for queries and mutations, on loopback. Not for the proxy.";
    zeroPort = port 4848 "zero-cache; it takes the next port too.";
    memoryMax = lib.mkOption {
      type = lib.types.str;
      default = "1536M";
      description = "The most memory everything of Steward's may use together.";
    };
  };

  config = lib.mkIf cfg.enable {
    users.users.${name} = {
      isSystemUser = true;
      group = name;
    };
    users.groups.${name} = { };

    services.postgresql = {
      enable = true;
      ensureDatabases = [ name ];
      ensureUsers = [
        {
          inherit name;
          ensureDBOwnership = true;
          ensureClauses.replication = true;
        }
      ];
    };

    systemd.slices.system-steward.sliceConfig.MemoryMax = cfg.memoryMax;

    systemd.services = {
      steward-server = {
        description = "Steward's web app and API";
        wantedBy = [ "multi-user.target" ];
        requires = [ "postgresql.target" ];
        after = [ "postgresql.target" "network-online.target" ];
        wants = [ "network-online.target" ];
        # It stops when the OpenID provider isn't up yet, so keep trying.
        startLimitIntervalSec = 0;
        environment = database // {
          API_PORT = toString cfg.apiPort;
          WEB_PORT = toString cfg.port;
          BASE_URL = cfg.baseURL;
          AUTH_SECRET_FILE = "/var/lib/${name}/auth-secret";
          OIDC_ISSUER = cfg.oidc.issuer;
          OIDC_CLIENT_ID = cfg.oidc.clientId;
          OIDC_CLIENT_SECRET_FILE = "%d/oidc";
        }
        // lib.optionalAttrs (cfg.claudeKeyFile != null) { CLAUDE_API_TOKEN_FILE = "%d/claude"; };
        # Signs the sessions; made once, kept here. A new one signs everyone out.
        preStart = ''
          [ -s "$AUTH_SECRET_FILE" ] || (umask 077; head -c 32 /dev/urandom | base64 -w0 > "$AUTH_SECRET_FILE")
        '';
        # Started means that the database is ready, which zero-cache waits for.
        postStart = ''
          until (exec 3<>/dev/tcp/localhost/${toString cfg.apiPort}) 2>/dev/null; do
            # It stopped: fail now, to be started again.
            kill -0 "$MAINPID" 2>/dev/null || exit 1
            sleep 0.2
          done
        '';
        serviceConfig = common // {
          ExecStart = lib.getExe' cfg.package "steward-server";
          LoadCredential = [
            "oidc:${cfg.oidc.clientSecretFile}"
          ]
          ++ lib.optional (cfg.claudeKeyFile != null) "claude:${cfg.claudeKeyFile}";
          # The OpenID provider and Claude, by their public addresses, but not the networks
          # this host is on, except for Tailscale's DNS.
          IPAddressDeny = [
            "10.0.0.0/8"
            "100.64.0.0/10"
            "169.254.0.0/16"
            "172.16.0.0/12"
            "192.168.0.0/16"
            "fc00::/7"
            "fe80::/10"
          ];
          IPAddressAllow = [ "localhost" "100.100.100.100" "fd7a:115c:a1e0::53" ];
        };
      };

      steward-zero = {
        description = "Steward's zero-cache";
        wantedBy = [ "multi-user.target" ];
        requires = [ "postgresql.target" ];
        wants = [ "steward-server.service" ];
        after = [ "postgresql.target" "steward-server.service" ];
        environment = database // {
          NODE_ENV = "production";
          DO_NOT_TRACK = "1";
          ZERO_APP_ID = name;
          ZERO_APP_PUBLICATIONS = "${name}_synced";
          ZERO_PORT = toString cfg.zeroPort;
          ZERO_REPLICA_FILE = "/var/lib/${name}/zero.db";
          # The session, for the server to tell who is asking.
          ZERO_QUERY_FORWARD_COOKIES = "true";
          ZERO_MUTATE_FORWARD_COOKIES = "true";
          ZERO_QUERY_URL = "http://localhost:${toString cfg.apiPort}/query";
          ZERO_MUTATE_URL = "http://localhost:${toString cfg.apiPort}/mutate";
          # The Postgres is shared: leave its connections to the others.
          ZERO_NUM_SYNC_WORKERS = "1";
          ZERO_UPSTREAM_MAX_CONNS = "5";
          ZERO_CVR_MAX_CONNS = "5";
          # There is only ever one zero-cache, so a restart takes over at once.
          ZERO_UPSTREAM_PG_RESUME_ORPHANED_SLOT_GRACE_PERIOD_MS = "0";
        };
        # zero-cache insists on one in production; made once, kept here.
        script = ''
          file=/var/lib/${name}/zero-admin-password
          [ -s "$file" ] || (umask 077; head -c 32 /dev/urandom | base64 -w0 > "$file")
          ZERO_ADMIN_PASSWORD=$(cat "$file")
          export ZERO_ADMIN_PASSWORD
          exec ${lib.getExe' cfg.package "steward-zero"}
        '';
        serviceConfig = common // {
          TimeoutStopSec = 30;
        };
      };
    };
  };
}
