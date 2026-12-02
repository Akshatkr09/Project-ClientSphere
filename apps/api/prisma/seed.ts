import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
async function main() {
  const passwordHash = await bcrypt.hash('ChangeMe123!', 12);
  const org = await prisma.organization.upsert({ where:{slug:'clientsphere-demo'}, update:{}, create:{name:'ClientSphere Demo',slug:'clientsphere-demo'} });
  const admin = await prisma.user.upsert({ where:{email:'admin@clientsphere.local'}, update:{passwordHash,organizationId:org.id,status:'ACTIVE',role:'ORG_ADMIN'}, create:{organizationId:org.id,email:'admin@clientsphere.local',name:'Alex Morgan',passwordHash,role:'ORG_ADMIN'} });
  const sales = await prisma.user.upsert({ where:{email:'sales@clientsphere.local'}, update:{passwordHash,organizationId:org.id,status:'ACTIVE',role:'SALES_REP'}, create:{organizationId:org.id,email:'sales@clientsphere.local',name:'Jordan Lee',passwordHash,role:'SALES_REP'} });
  const team = await prisma.team.upsert({where:{organizationId_name:{organizationId:org.id,name:'Enterprise Sales'}},update:{},create:{organizationId:org.id,name:'Enterprise Sales'}});
  await prisma.teamMember.upsert({where:{teamId_userId:{teamId:team.id,userId:admin.id}},update:{},create:{teamId:team.id,userId:admin.id}});
  await prisma.teamMember.upsert({where:{teamId_userId:{teamId:team.id,userId:sales.id}},update:{},create:{teamId:team.id,userId:sales.id}});
  const pipeline = await prisma.pipeline.upsert({where:{organizationId_name:{organizationId:org.id,name:'New Business'}},update:{},create:{organizationId:org.id,name:'New Business',isDefault:true}});
  const stageDefinitions = [{name:'Qualification',position:1,probability:15},{name:'Needs Analysis',position:2,probability:35},{name:'Proposal',position:3,probability:60},{name:'Negotiation',position:4,probability:85}];
  const stages = [];
  for (const stage of stageDefinitions) stages.push(await prisma.pipelineStage.upsert({where:{pipelineId_name:{pipelineId:pipeline.id,name:stage.name}},update:stage,create:{pipelineId:pipeline.id,...stage}}));
  const company = await prisma.company.upsert({where:{organizationId_name:{organizationId:org.id,name:'Northstar Systems'}},update:{},create:{organizationId:org.id,ownerId:sales.id,name:'Northstar Systems',website:'https://example.com',industry:'Technology'}});
  const contact = await prisma.contact.create({data:{organizationId:org.id,ownerId:sales.id,firstName:'Taylor',lastName:'Reed',email:'taylor.reed@example.com',title:'VP of Operations',companies:{create:{companyId:company.id,isPrimary:true}}}});
  await prisma.lead.createMany({data:[
    {organizationId:org.id,ownerId:sales.id,firstName:'Morgan',lastName:'Chen',email:'morgan.chen@example.com',companyName:'Acme Analytics',source:'WEBSITE',status:'NEW',score:72},
    {organizationId:org.id,ownerId:sales.id,firstName:'Sam',lastName:'Patel',email:'sam.patel@example.com',companyName:'BluePeak Retail',source:'REFERRAL',status:'CONTACTED',score:84},
    {organizationId:org.id,ownerId:admin.id,firstName:'Casey',lastName:'Wong',email:'casey.wong@example.com',companyName:'BrightPath Health',source:'EVENT',status:'QUALIFIED',score:91}
  ],skipDuplicates:true});
  const existingOpp = await prisma.opportunity.findFirst({where:{organizationId:org.id,name:'Northstar CRM Expansion'}});
  if (!existingOpp) await prisma.opportunity.create({data:{organizationId:org.id,pipelineId:pipeline.id,stageId:stages[2]!.id,ownerId:sales.id,name:'Northstar CRM Expansion',amount:48500,currency:'USD',expectedClose:new Date(Date.now()+45*86400000),members:{create:[{userId:admin.id,accessLevel:'COLLABORATOR'}]}}});
  await prisma.activity.create({data:{organizationId:org.id,contactId:contact.id,type:'MEETING',subject:'Discovery call with Northstar',description:'Understand current customer operations and reporting needs.',status:'PLANNED',dueAt:new Date(Date.now()+2*86400000)}});
  console.log('Seed completed. Local demo users: admin@clientsphere.local and sales@clientsphere.local (ChangeMe123!).');
}
main().catch((error)=>{console.error(error);process.exitCode=1;}).finally(async()=>prisma.$disconnect());
