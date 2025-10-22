import { Context, Schema, h } from 'koishi'
import {} from 'koishi-plugin-puppeteer'

export const name = 'ai-chat-huangli'

export const inject = ['puppeteer']

export interface Config {
  apiKey: string
}

export const Config: Schema<Config> = Schema.object({
  apiKey: Schema.string().description('poixe.com 的 API Key。').required(),
})

export function apply(ctx: Context, config: Config) {
  ctx.command('ai <prompt:text>', '与 AI 对话')
    .action(async ({ session }, prompt) => {
      if (!prompt) return '请输入问题。'
      try {
        const response = await ctx.http.post('https://api.poixe.com/v1/chat/completion', {
          messages: [
            { role: 'user', content: prompt },
          ],
        }, {
          headers: {
            'Authorization': `Bearer ${config.apiKey}`,
          },
        })

        if (response.choices && response.choices.length > 0) {
          return response.choices[0].message.content
        } else {
          return '抱歉，AI 没有返回有效的结果。'
        }
      } catch (error) {
        ctx.logger.error(error)
        return '调用 AI 服务时出现错误。'
      }
    })

  ctx.command('huangli', '查看今日黄历')
    .alias('黄历')
    .action(async ({ session }) => {
      let page
      try {
        page = await ctx.puppeteer.page()
        await page.goto('https://www.huangli123.net/huangli/', { waitUntil: 'networkidle0' })
        
        // 截取特定元素
        const element = await page.$('.today_left');
        if (!element) {
          return '无法找到黄历内容，网站结构可能已变更。';
        }

        const imageBuffer = await element.screenshot();
        await session.send(h.image(imageBuffer, 'image/png'))
      } catch (error) {
        ctx.logger.error(error)
        return '获取黄历截图失败。'
      } finally {
        if (page) await page.close()
      }
    })
}
