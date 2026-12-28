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

    # Public and without a login so far: it reaches this host's loopback and
    # Postgres's socket, nothing else on the network.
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
      # What zero-cache replicates: every table in public, those made later
      # too. Only a superuser may say that, which Steward's role isn't.
      steward-publication = {
        description = "Steward's Postgres publication";
        requires = [ "postgresql.target" ];
        after = [ "postgresql.target" ];
        path = [ config.services.postgresql.package ];
        serviceConfig = {
          Type = "oneshot";
          RemainAfterExit = true;
          User = "postgres";
        };
        script = ''
          if [ -z "$(psql -d ${name} -Atc "SELECT 1 FROM pg_publication WHERE pubname = '${name}_public'")" ]; then
            psql -d ${name} -v ON_ERROR_STOP=1 -c 'CREATE PUBLICATION ${name}_public FOR TABLES IN SCHEMA public'
          fi
        '';
      };

      steward-server = {
        description = "Steward's web app and API";
        wantedBy = [ "multi-user.target" ];
        requires = [ "postgresql.target" ];
        after = [ "postgresql.target" ];
        environment = database // {
          API_PORT = toString cfg.apiPort;
          WEB_PORT = toString cfg.port;
        };
        path = [ config.services.postgresql.package ];
        preStart = "psql -d ${name} -q -v ON_ERROR_STOP=1 -f ${cfg.package}/share/steward/schema.sql";
        serviceConfig = common // {
          ExecStart = lib.getExe' cfg.package "steward-server";
        };
      };

      steward-zero = {
        description = "Steward's zero-cache";
        wantedBy = [ "multi-user.target" ];
        requires = [ "postgresql.target" "steward-publication.service" ];
        wants = [ "steward-server.service" ];
        after = [ "postgresql.target" "steward-publication.service" "steward-server.service" ];
        environment = database // {
          NODE_ENV = "production";
          DO_NOT_TRACK = "1";
          ZERO_APP_ID = name;
          ZERO_APP_PUBLICATIONS = "${name}_public";
          ZERO_PORT = toString cfg.zeroPort;
          ZERO_REPLICA_FILE = "/var/lib/${name}/zero.db";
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
