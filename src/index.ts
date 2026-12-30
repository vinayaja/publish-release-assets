import { getInput, setFailed, getBooleanInput, warning } from "@actions/core";
import { context, getOctokit } from "@actions/github"; 
import { readFileSync } from "fs";

export async function run() {
    const token = getInput("gh-token").trim();
    const releaseTag = getInput("release-tag").trim();
    const assetNames = getInput("asset-names").trim();
    const assetPath = getInput("path").trim() || process.env.GITHUB_WORKSPACE || process.cwd();
    const overwrite:boolean = getBooleanInput("overwrite");
    const octoKit = getOctokit(token);

    async function uploadAsset(assetName: string, assetDirectory: string, releaseId: number){
        
        console.log(`Uploading asset ${assetName}`);
        const zipFiledata = readFileSync(`${assetDirectory}/${assetName}`);
 
        const upload =  (await octoKit.rest.repos.uploadReleaseAsset({
            owner: context.repo.owner,
            repo: context.repo.repo,
            release_id: releaseId,
            name: assetName,
            data: zipFiledata as unknown as string,
            headers: {
                'X-GitHub-Api-Version': '2022-11-28',
                'content-type': 'application/octet-stream',
                'content-length': zipFiledata.length
            }
        }));
        
        console.log(upload.data);
    }

    try{  
        if (!token) throw new Error("gh-token is required");
        if (!releaseTag) throw new Error("release-tag is required");
        if (!assetNames) throw new Error("asset-names is required");
                
        const releaseId =  (await octoKit.rest.repos.getReleaseByTag({
                owner: context.repo.owner,
                repo: context.repo.repo,
                tag: releaseTag,
                headers: {
                'X-GitHub-Api-Version': '2022-11-28'
                }
            })).data.id;
        
        const assetIds = (await octoKit.rest.repos.listReleaseAssets({
            owner: context.repo.owner,
            repo: context.repo.repo,
            release_id: releaseId,
            headers: {
            'X-GitHub-Api-Version': '2022-11-28'
            }
        })).data;

        interface asset {
            assetId: number;
            assetName: string;
          }
        const existingAssets: asset[] = []

        for(const assetId of assetIds)
        {
            existingAssets.push({ assetId: assetId.id, assetName: assetId.name });
        }

        const allAssetNames = [...new Set(assetNames.split(',').map(name => name.trim()).filter(Boolean))];
            
        for(const assetName of allAssetNames)
        {             
            const existingAsset = existingAssets.find(asset => asset.assetName === assetName);
            if(existingAsset)
            {
                if(overwrite)
                {
                    warning(`overwrite is set to ${overwrite}, deleting existing asset`);
                    await octoKit.rest.repos.deleteReleaseAsset({
                        owner: context.repo.owner,
                        repo: context.repo.repo,
                        release_id: releaseId,
                        asset_id: existingAsset.assetId,
                        headers: {
                            'X-GitHub-Api-Version': '2022-11-28'
                            }
                    });
                    await uploadAsset(assetName, assetPath, releaseId);
                }
                else{
                    setFailed(`${assetName} already exists, please set overwrite input as True`);
                    break;
                }
            }
            else{
                console.log(`${assetName} does not exists, proceeding upload`);
                await uploadAsset(assetName, assetPath, releaseId);
            };        
        };
            
        
    }   catch(error){
        setFailed((error as Error)?.message ?? "Unknown error");
    }
    
}

if(!process.env.JEST_WORKER_ID){
    run();
}