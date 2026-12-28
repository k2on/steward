{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs, ... }:
    let
      eachSystem = f: nixpkgs.lib.genAttrs [ "aarch64-linux" "x86_64-linux" "aarch64-darwin" ]
        (system: f nixpkgs.legacyPackages.${system});
    in {
      packages = eachSystem (pkgs: { default = pkgs.callPackage ./nix/package.nix { }; });

      nixosModules.default = import ./nix/module.nix self;

      devShells = eachSystem (pkgs: {
        default = pkgs.mkShellNoCC {
          packages = [ pkgs.nodejs pkgs.bun pkgs.postgresql_18.out pkgs.mprocs ];
        };
      });
    };
}
