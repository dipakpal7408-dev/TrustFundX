const fs = require("fs");
const path = require("path");
const { ethers, network, artifacts } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  const chainInfo = await ethers.provider.getNetwork();
  const chainId = Number(chainInfo.chainId);

  console.log("Deploying TrustFundX...");
  console.log("Network:", network.name, "| Chain ID:", chainId);
  console.log("Deployer:", deployer.address);

  const TrustFundX = await ethers.getContractFactory("TrustFundX");
  const trustFundX = await TrustFundX.deploy();
  await trustFundX.waitForDeployment();

  const contractAddress = await trustFundX.getAddress();
  console.log("TrustFundX deployed to:", contractAddress);

  // Read compiled ABI from Hardhat artifacts
  const artifact = await artifacts.readArtifact("TrustFundX");

  // Save contract address and ABI to frontend/src/config/contractArtifact.json
  const outDir = path.join(__dirname, "..", "frontend", "src", "config");
  const outFile = path.join(outDir, "contractArtifact.json");
  fs.mkdirSync(outDir, { recursive: true });

  let existing = {};
  if (fs.existsSync(outFile)) {
    try {
      existing = JSON.parse(fs.readFileSync(outFile, "utf8"));
    } catch {
      existing = {};
    }
  }

  const addressesByChain = {
    ...(existing.addressesByChain || {}),
    [String(chainId)]: contractAddress,
  };

  const payload = {
    contractName: "TrustFundX",
    address: contractAddress,
    chainId,
    networkName: network.name,
    deployedAt: new Date().toISOString(),
    addressesByChain,
    abi: artifact.abi,
  };

  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log("Saved ABI and deployment metadata to:", outFile);
}

main().catch((error) => {
  console.error("Deployment failed:", error);
  process.exitCode = 1;
});
