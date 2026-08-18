
'use server';

import type { SignaturePlan, PricingConfig } from "@/types";
import path from 'path';
import fs from 'fs/promises';

/**
 * Fetches all signature plans and dynamic pricing configuration
 * from the local plans.json file.
 *
 * @returns A promise that resolves to an object containing plans and pricingConfig.
 */
export async function getPlansAndPricingConfig(): Promise<{ plans: SignaturePlan[]; pricingConfig: PricingConfig }> {
  const defaultPricingConfig: PricingConfig = {
    costPerAccount: 25.99,
    costPerMachine: 59.99,
    accountDiscountRate: 0.05,
    machineDiscountRate: 0.15,
    pageLink: 'https://autozapplus.com.br',
  };

  try {
    // Construct the path to the file in the public directory
    const filePath = path.join(process.cwd(), 'public', 'plans.json');
    const fileContents = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(fileContents);
    
    let plans: SignaturePlan[] = [];
    let pricingConfig: PricingConfig = { ...defaultPricingConfig };

    if (typeof data === 'object' && data !== null) {
      // Extract plans
      Object.keys(data).forEach(key => {
        if (data[key] && typeof data[key] === 'object' && data[key].id && data[key].name && typeof data[key].price === 'number') {
          const item = data[key];
          plans.push({
            id: item.id,
            name: item.name,
            description: item.description,
            price: Number(item.price),
            currency: item.currency,
            features: Array.isArray(item.features) ? item.features : [],
          });
        }
      });

      // Extract pricing configuration
      pricingConfig.costPerAccount = typeof data.conta === 'number' ? data.conta : defaultPricingConfig.costPerAccount;
      pricingConfig.costPerMachine = typeof data.maquina === 'number' ? data.maquina : defaultPricingConfig.costPerMachine;
      pricingConfig.accountDiscountRate = typeof data['desconto-conta'] === 'number' ? data['desconto-conta'] / 100 : defaultPricingConfig.accountDiscountRate;
      pricingConfig.machineDiscountRate = typeof data['desconto-maquina'] === 'number' ? data['desconto-maquina'] / 100 : defaultPricingConfig.machineDiscountRate;
      
      const incomingPageLink = typeof data['link-pagina'] === 'string' ? data['link-pagina'] : null;
      if (incomingPageLink && (incomingPageLink.includes('autozapplus.com.br') || incomingPageLink.includes('localhost'))) {
          pricingConfig.pageLink = incomingPageLink;
      }
      
    } else {
      console.warn("plans.json data is not in a recognized object format. Using defaults.");
    }
    
    return { plans, pricingConfig };

  } catch (error) {
    console.error("Error reading or parsing local plans.json file: ", error);
    // In case of an error (e.g., file not found), return empty plans and default config
    return { plans: [], pricingConfig: defaultPricingConfig };
  }
}
